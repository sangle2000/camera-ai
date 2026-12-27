import { BOM, DEFECTS, STATIONS, measOf, routeOf, station } from './catalog.js'

// RNG có hạt giống để reducer thuần và kiểm thử lặp lại được
export function rng(seed) {
  let a = seed >>> 0
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  next.normal = () => Math.sqrt(-2 * Math.log(next() || 1e-9)) * Math.cos(2 * Math.PI * next())
  return next
}
const round = (v, dp) => Number(v.toFixed(dp))
export const inLimits = (m, v) => Number.isFinite(v) && (m.lo == null || v >= m.lo) && (m.hi == null || v <= m.hi)

export function sampleMeasures(st, productId, r) {
  const out = {}
  for (const m of measOf(st, productId)) out[m.key] = round(Math.max(0, Math.min(m.unit === '%' && m.hi === 100 ? 100 : Infinity, m.mid + r.normal() * m.sd)), m.dp ?? 1)
  return out
}
export const failedMeasures = (st, productId, values) => measOf(st, productId).filter((m) => !inLimits(m, values[m.key]))

/* ---------- Vật tư ---------- */
export const freeStock = (lots, itemId) => lots.filter((l) => l.item === itemId && l.status === 'Đạt').reduce((a, l) => a + l.left, 0)
export function shortages(lots, productId, qty) {
  return Object.entries(BOM[productId])
    .map(([itemId, per]) => ({ item: itemId, need: per * qty, have: freeStock(lots, itemId) }))
    .filter((x) => x.have < x.need)
}
// Xuất theo FIFO, chỉ từ lô đã đạt IQC
export function allocate(lots, productId, qty) {
  if (shortages(lots, productId, qty).length) return null
  const next = lots.map((l) => ({ ...l }))
  const issued = []
  for (const [itemId, per] of Object.entries(BOM[productId])) {
    let need = per * qty
    for (const l of next.filter((x) => x.item === itemId && x.status === 'Đạt' && x.left > 0).sort((a, b) => a.at - b.at)) {
      if (!need) break
      const take = Math.min(need, l.left)
      l.left -= take
      need -= take
      issued.push({ item: itemId, lot: l.id, qty: take })
    }
  }
  return { lots: next, issued }
}
// Các lô linh kiện nằm trong sản phẩm thứ i của lệnh (có thể nhiều lô nếu lô cũ hết giữa chừng)
export function lotsOfUnit(wo, index) {
  return Object.entries(BOM[wo.product]).map(([itemId, per]) => {
    const from = index * per
    const to = from + per
    let pos = 0
    const hit = []
    for (const x of wo.issued.filter((y) => y.item === itemId)) {
      if (pos < to && pos + x.qty > from) hit.push(x.lot)
      pos += x.qty
    }
    return { item: itemId, lots: hit }
  })
}

/* ---------- Thực thi ---------- */
export function applyResult(unit, stationId, { pass, values, defect, at, by }) {
  if (unit.status !== 'Đang làm') throw new Error('Sản phẩm không ở trạng thái đang làm')
  if (unit.at !== stationId) throw new Error(`Sai trạm: sản phẩm đang chờ ở ${unit.at}`)
  const st = station(stationId)
  const ok = pass && failedMeasures(st, unit.product, values).length === 0
  const rec = { st: stationId, ok, values, at, by }
  if (!ok) rec.defect = defect || st.defects[0]
  const u = { ...unit, log: [...unit.log, rec] }
  if (!ok) return { ...u, status: 'Chờ xử lý' }
  if (st.assignsSn && !u.sn) {
    u.sn = `SN${String(u.no).padStart(6, '0')}`
    u.mac = `02:CA:0A:${[16, 8, 0].map((s) => ((u.no >> s) & 255).toString(16).padStart(2, '0').toUpperCase()).join(':')}`
  }
  const route = routeOf(unit.product)
  const nxt = route[route.findIndex((s) => s.id === stationId) + 1]
  return nxt ? { ...u, at: nxt.id } : { ...u, at: null, status: 'Hoàn thành' }
}
export function rework(unit, { at, by }) {
  const last = unit.log.at(-1)
  const back = DEFECTS[last.defect].repair
  return { ...unit, status: 'Đang làm', at: back, log: [...unit.log, { st: last.st, note: `Sửa lại, quay về ${station(back).name}`, at, by }] }
}

/* ---------- Chỉ số ---------- */
export function oee({ planned, down, ideal, total, good }) {
  const run = planned - down
  const a = planned > 0 ? run / planned : 0
  const p = run > 0 ? Math.min(1, (ideal * total) / (run * 60)) : 0
  const q = total > 0 ? good / total : 0
  return { a, p, q, oee: a * p * q }
}
export function stationYield(units) {
  return STATIONS.map((s) => {
    let first = 0
    let pass = 0
    for (const u of units) {
      const r = u.log.find((x) => x.st === s.id && x.ok != null)
      if (r) { first++; if (r.ok) pass++ }
    }
    return { id: s.id, name: s.name, first, pass, fpy: first ? pass / first : null }
  })
}
// FPY toàn tuyến: đạt mọi trạm ngay lần đầu / đã ra khỏi tuyến
export function lineFpy(units) {
  const done = units.filter((u) => u.status === 'Hoàn thành' || u.status === 'Loại bỏ')
  return done.length ? done.filter((u) => u.status === 'Hoàn thành' && u.log.every((r) => r.ok)).length / done.length : null
}
export function pareto(units) {
  const c = {}
  for (const u of units) for (const r of u.log) if (r.defect) c[r.defect] = (c[r.defect] || 0) + 1
  const total = Object.values(c).reduce((a, b) => a + b, 0)
  let cum = 0
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ id, name: DEFECTS[id].name, sev: DEFECTS[id].sev, n, cum: (cum += n) / total }))
}

/* ---------- Dự báo bảo trì ---------- */
export function fit(ys) {
  const n = ys.length
  const mx = (n - 1) / 2
  const my = ys.reduce((a, b) => a + b, 0) / n
  let sxy = 0, sxx = 0, syy = 0
  ys.forEach((y, x) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2 })
  const slope = sxx ? sxy / sxx : 0
  return { slope, intercept: my - slope * mx, r2: syy ? sxy ** 2 / (sxx * syy) : 0 }
}
// Số ngày tới khi đường xu hướng chạm ngưỡng; null = chưa đủ căn cứ để dự báo
export function daysToLimit(series, limit) {
  if (series.at(-1) >= limit) return 0
  if (series.length < 7) return null
  const { slope, intercept, r2 } = fit(series)
  if (slope <= 0 || r2 < 0.5) return null
  return Math.max(0, Math.ceil((limit - intercept) / slope - (series.length - 1)))
}
export const riskOf = (d) => (d == null ? 'Chưa đủ dữ liệu' : d <= 7 ? 'Khẩn' : d <= 21 ? 'Lên lịch' : 'Ổn')
