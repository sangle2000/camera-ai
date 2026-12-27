import { MACHINES, STATIONS, byId, product, station } from './catalog.js'
import { judgeLot } from './aql.js'
import { allocate, applyResult, inLimits, rework, rng, sampleMeasures } from './logic.js'

const FAIL_RATE = 0.012
const pad = (n, w = 3) => String(n).padStart(w, '0')
const OPERATORS = ['Ca A', 'Ca B']

export function releaseOrder(s, id, at) {
  const wo = byId(s.orders, id)
  if (!wo || wo.status !== 'Kế hoạch') return s
  const a = allocate(s.lots, wo.product, wo.qty)
  if (!a) return s
  const units = Array.from({ length: wo.qty }, (_, i) => ({
    id: `${id}-${pad(i + 1)}`, no: s.nextNo + i, wo: id, index: i, product: wo.product, status: 'Đang làm', at: STATIONS[0].id, sn: null, mac: null, log: [],
  }))
  return { ...s, lots: a.lots, nextNo: s.nextNo + wo.qty, units: [...s.units, ...units],
    orders: s.orders.map((o) => (o.id === id ? { ...o, status: 'Đang chạy', issued: a.issued, startedAt: at } : o)) }
}

// Mọi sản phẩm đã rời tuyến thì lệnh chuyển sang chờ OQC
function settleOrders(s) {
  const open = new Set(s.units.filter((u) => u.status === 'Đang làm' || u.status === 'Chờ xử lý').map((u) => u.wo))
  if (!s.orders.some((o) => o.status === 'Đang chạy' && !open.has(o.id))) return s
  return { ...s, orders: s.orders.map((o) => {
    if (o.status !== 'Đang chạy' || open.has(o.id)) return o
    const good = s.units.filter((u) => u.wo === o.id && u.status === 'Hoàn thành').length
    return { ...o, status: good ? 'Chờ OQC' : 'Đóng' }
  }) }
}
const alert = (s, a) => ({ ...s, nextAlert: s.nextAlert + 1, alerts: [{ id: s.nextAlert, open: true, ...a }, ...s.alerts].slice(0, 60) })

function record(s, unitId, stationId, res) {
  const unit = byId(s.units, unitId)
  if (!unit) return s
  const u = applyResult(unit, stationId, res)
  const ok = u.log.at(-1).ok
  return { ...s, units: s.units.map((x) => (x.id === unitId ? u : x)),
    machines: s.machines.map((m) => (m.id === station(stationId).machine ? { ...m, total: m.total + 1, good: m.good + (ok ? 1 : 0) } : m)) }
}

export function tick(s, { seed, at }) {
  const r = rng(seed)
  let n = { ...s, clock: s.clock + 1 }
  // 1. Cảm biến
  for (const spec of MACHINES) {
    const m = byId(n.machines, spec.id)
    const g = spec.signal
    const drift = m.fault ? (g.hi - g.base) * Math.min(1.5, 0.35 * (m.faultAge + 1)) : 0
    const v = Number((g.base + drift + r.normal() * g.sd).toFixed(1))
    const out = !inLimits(g, v)
    const streak = out ? m.streak + 1 : 0
    let status = m.status
    if (status === 'Chạy' && streak >= 3) status = 'Dừng'
    const nm = { ...m, streak, status, faultAge: m.fault ? m.faultAge + 1 : 0, live: [...m.live, { t: n.clock, v }].slice(-60) }
    n = { ...n, machines: n.machines.map((x) => (x.id === m.id ? nm : x)) }
    if (streak === 1 && m.status === 'Chạy') n = alert(n, { machine: m.id, level: 'Cảnh báo', text: `${g.label} ${String(v).replace(".", ",")} ${g.unit}, ngoài khoảng ${g.lo}–${g.hi}`, at })
    if (status === 'Dừng' && m.status === 'Chạy') n = alert(n, { machine: m.id, level: 'Dừng máy', text: `${g.label} vượt ngưỡng 3 lần liên tiếp, máy tự dừng`, at })
  }
  // 2. Mỗi trạm xử lý tối đa 1 sản phẩm mỗi nhịp (1 phút mô phỏng), đi từ cuối tuyến lên
  for (const st of [...STATIONS].reverse()) {
    const m = byId(n.machines, st.machine)
    const queue = n.units.filter((u) => u.at === st.id && u.status === 'Đang làm')
    if (!queue.length) continue // hết việc: không tính vào thời gian kế hoạch
    const stopped = m.status !== 'Chạy'
    n = { ...n, machines: n.machines.map((x) => (x.id === m.id ? { ...x, planned: x.planned + 1, down: x.down + (stopped ? 1 : 0) } : x)) }
    if (stopped) continue
    const values = sampleMeasures(st, queue[0].product, r)
    const pass = r() > FAIL_RATE
    n = record(n, queue[0].id, st.id, { pass, values, defect: st.defects[Math.floor(r() * st.defects.length)], at, by: 'Mô phỏng' })
  }
  // 3. Bàn sửa chữa: mỗi nhịp xử lý tối đa 1 sản phẩm lỗi, hỏng quá 2 lần thì loại
  const held = n.units.find((u) => u.status === 'Chờ xử lý')
  if (held && r() < 0.35) {
    const fails = held.log.filter((x) => x.ok === false).length
    const u = fails > 2 ? { ...held, status: 'Loại bỏ', at: null } : rework(held, { at, by: 'Mô phỏng' })
    n = { ...n, units: n.units.map((x) => (x.id === held.id ? u : x)) }
  }
  return settleOrders(n)
}

export function reducer(s, a) {
  switch (a.type) {
    case 'reset': return a.state
    case 'sim': return { ...s, running: a.on }
    case 'tick': return tick(s, a)
    case 'order/create': {
      if (!product(a.product) || !(a.qty > 0)) return s
      return { ...s, nextOrder: s.nextOrder + 1, orders: [{ id: `WO-${pad(s.nextOrder)}`, product: a.product, qty: a.qty, due: a.due, status: 'Kế hoạch', issued: [], createdAt: a.at }, ...s.orders] }
    }
    case 'order/release': return releaseOrder(s, a.id, a.at)
    case 'order/oqc': {
      const wo = byId(s.orders, a.id)
      if (wo?.status !== 'Chờ OQC') return s
      const lot = s.units.filter((u) => u.wo === a.id && u.status === 'Hoàn thành').length
      const ok = judgeLot(lot, a.found)
      return { ...s, orders: s.orders.map((o) => (o.id === a.id ? { ...o, status: ok ? 'Hoàn thành' : 'Giữ lô', oqc: { ...a.found, lot, ok, at: a.at } } : o)) }
    }
    // Lô bị giữ: phân loại 100% rồi trình OQC lại
    case 'order/resubmit': return { ...s, orders: s.orders.map((o) => (o.id === a.id && o.status === 'Giữ lô' ? { ...o, status: 'Chờ OQC' } : o)) }
    case 'unit/record': return settleOrders(record(s, a.unit, a.station, { ...a.result, at: a.at, by: a.by || OPERATORS[0] }))
    case 'unit/rework': return { ...s, units: s.units.map((u) => (u.id === a.unit && u.status === 'Chờ xử lý' ? rework(u, { at: a.at, by: OPERATORS[0] }) : u)) }
    case 'unit/scrap': return settleOrders({ ...s, units: s.units.map((u) => (u.id === a.unit && u.status === 'Chờ xử lý' ? { ...u, status: 'Loại bỏ', at: null } : u)) })
    case 'lot/receive': return { ...s, nextLot: s.nextLot + 1, lots: [{ id: `LOT-${pad(s.nextLot, 4)}`, item: a.item, qty: a.qty, left: a.qty, supplier: a.supplier, status: 'Chờ IQC', at: a.at }, ...s.lots] }
    case 'lot/iqc': return { ...s, lots: s.lots.map((l) => (l.id === a.id && l.status === 'Chờ IQC' ? { ...l, status: a.docs && judgeLot(l.qty, a.found) ? 'Đạt' : 'Loại', iqc: { ...a.found, docs: a.docs, at: a.at } } : l)) }
    case 'machine/fault': return { ...s, machines: s.machines.map((m) => (m.id === a.id ? { ...m, fault: true, faultAge: 0 } : m)) }
    case 'alert/ack': return { ...s, alerts: s.alerts.map((x) => (x.id === a.id ? { ...x, open: false } : x)) }
    case 'maint/create': {
      if (s.maint.some((x) => x.machine === a.machine && x.status === 'Mở')) return s
      return { ...s, nextMaint: s.nextMaint + 1, maint: [{ id: `BT-${pad(s.nextMaint)}`, machine: a.machine, kind: a.kind, reason: a.reason, status: 'Mở', at: a.at }, ...s.maint] }
    }
    case 'maint/done': {
      const mo = byId(s.maint, a.id)
      if (mo?.status !== 'Mở') return s
      const spec = byId(MACHINES, mo.machine)
      return { ...s, maint: s.maint.map((x) => (x.id === a.id ? { ...x, status: 'Xong', doneAt: a.at } : x)),
        alerts: s.alerts.map((x) => (x.machine === mo.machine ? { ...x, open: false } : x)),
        // Thay bộ phận hao mòn: chuỗi đo bắt đầu lại, hệ thống chờ đủ 7 điểm mới dự báo tiếp
        machines: s.machines.map((m) => (m.id === mo.machine ? { ...m, status: 'Chạy', fault: false, faultAge: 0, streak: 0, wear: [spec.wear.start] } : m)) }
    }
    default: return s
  }
}
