import { ITEMS, MACHINES, STATIONS } from './catalog.js'
import { rng } from './logic.js'
import { reducer, tick } from './reducer.js'

const DAY = 864e5
const SUPPLIER = { 'SOC-1106': 'Rockchip (đại lý)', 'SOC-1126': 'Rockchip (đại lý)', 'SEN-3336': 'SmartSens (đại lý)', 'SEN-415': 'Sony (đại lý)' }

export function seedState(now = Date.now()) {
  const r = rng(2026)
  const start = now - 6 * 36e5
  let lot = 1
  const lots = []
  for (const it of ITEMS) {
    const first = it.id === 'IR-850' ? 700 : ['PCB-A', 'SOC-1106', 'SEN-3336'].includes(it.id) ? 130 : it.id.includes('1126') || it.id === 'SEN-415' ? 60 : 110
    for (const [i, qty] of [first, first * 2].entries())
      lots.push({ id: `LOT-${String(lot++).padStart(4, '0')}`, item: it.id, qty, left: qty, supplier: SUPPLIER[it.id] || `Nhà cung cấp mẫu ${1 + (lot % 3)}`, status: 'Đạt', at: now - (20 - i * 8) * DAY,
        iqc: { critical: 0, major: 0, minor: 0, docs: true, at: now - (19 - i * 8) * DAY } })
  }
  const wait = (item, qty) => lots.push({ id: `LOT-${String(lot++).padStart(4, '0')}`, item, qty, left: qty, supplier: 'Nhà cung cấp mẫu 2', status: 'Chờ IQC', at: now - DAY })
  wait('LEN-M12', 400)
  wait('NAND-256', 500)

  let s = {
    v: 1, running: true, clock: 0, lots, units: [], orders: [], alerts: [], maint: [],
    nextNo: 1, nextOrder: 1, nextLot: lot, nextAlert: 1, nextMaint: 1,
    machines: MACHINES.map((m) => ({
      id: m.id, status: 'Chạy', fault: false, faultAge: 0, streak: 0, live: [], planned: 0, down: 0, total: 0, good: 0,
      ideal: STATIONS.find((x) => x.machine === m.id).cycle,
      wear: Array.from({ length: 30 }, (_, d) => Number((m.wear.start + m.wear.slope * d + r.normal() * m.wear.slope * 1.2).toFixed(3))),
    })),
  }
  const act = (a) => { s = reducer(s, { at: start, ...a }) }
  act({ type: 'order/create', product: 'CAM-IN3', qty: 60, due: now + DAY })
  act({ type: 'order/create', product: 'CAM-IN3', qty: 90, due: now + 3 * DAY })
  act({ type: 'order/create', product: 'CAM-OUT3', qty: 40, due: now + 5 * DAY })
  act({ type: 'order/create', product: 'CAM-IN3', qty: 150, due: now + 9 * DAY })
  // Dựng lịch sử bằng chính bộ mô phỏng, nên số liệu ban đầu nhất quán với luật nghiệp vụ
  const N = 125
  for (let i = 0; i < N; i++) {
    const at = start + (i * (now - start)) / N
    if (i === 0) act({ type: 'order/release', id: 'WO-001' })
    if (i === 20) act({ type: 'order/release', id: 'WO-002', at })
    if (i === 40) act({ type: 'order/release', id: 'WO-003', at })
    if (i === 48) act({ type: 'machine/fault', id: 'M-LEK' })
    if (i === 62) { act({ type: 'maint/create', machine: 'M-LEK', kind: 'Sửa chữa', reason: 'Áp suất thử vượt ngưỡng, máy tự dừng', at }); act({ type: 'maint/done', id: 'BT-001', at }) }
    s = tick(s, { seed: 7000 + i, at })
  }
  return s
}
