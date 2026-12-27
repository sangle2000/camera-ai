import test from 'node:test'
import assert from 'node:assert/strict'
import { samplingPlan, judgeLot } from '../src/domain/aql.js'
import { allocate, applyResult, daysToLimit, lotsOfUnit, oee, lineFpy, shortages, rework } from '../src/domain/logic.js'
import { routeOf, STATIONS } from '../src/domain/catalog.js'
import { reducer, tick } from '../src/domain/reducer.js'
import { seedState } from '../src/domain/seed.js'

const NOW = Date.UTC(2026, 11, 26)
const lot = (id, item, left, at, status = 'Đạt') => ({ id, item, qty: left, left, at, status })

test('AQL: đối chiếu bảng ISO 2859-1 mức II', () => {
  const p = samplingPlan(2000)
  assert.deepEqual([p.letter, p.major, p.minor], ['K', { n: 125, ac: 2, re: 3 }, { n: 125, ac: 5, re: 6 }])
  const h = samplingPlan(500)
  assert.deepEqual([h.letter, h.major.n, h.major.ac, h.minor.n, h.minor.ac], ['H', 80, 1, 50, 2])
  assert.equal(samplingPlan(10).major.n, 10) // mẫu lớn hơn lô thì kiểm 100%
  assert.equal(judgeLot(500, { critical: 1 }), false)
  assert.equal(judgeLot(500, { major: 1, minor: 2 }), true)
  assert.equal(judgeLot(500, { major: 2 }), false)
})
test('Định tuyến: X-ray chỉ dành cho sản phẩm BGA', () => {
  assert.equal(routeOf('CAM-IN3').some((s) => s.id === 'XRAY'), false)
  assert.equal(routeOf('CAM-PRO4').some((s) => s.id === 'XRAY'), true)
})
test('OEE = A × P × Q', () => {
  const o = oee({ planned: 480, down: 48, ideal: 30, total: 778, good: 750 })
  assert.ok(Math.abs(o.a - 0.9) < 1e-9)
  assert.ok(Math.abs(o.p - (30 * 778) / (432 * 60)) < 1e-9)
  assert.ok(Math.abs(o.oee - o.a * o.p * o.q) < 1e-12)
  assert.equal(oee({ planned: 0, down: 0, ideal: 30, total: 0, good: 0 }).oee, 0)
})
const base = ['SOC-1106', 'SEN-3336', 'LEN-395', 'PCB-A', 'NAND-256', 'HSG-IN']
test('Vật tư: FIFO, bỏ qua lô chưa đạt IQC, truy được lô theo từng sản phẩm', () => {
  const lots = [...base.slice(1).map((i) => lot('L-' + i, i, 100, 1)), lot('B', 'SOC-1106', 50, 2), lot('A', 'SOC-1106', 3, 1), lot('C', 'SOC-1106', 999, 0, 'Chờ IQC')]
  assert.equal(shortages(lots, 'CAM-IN3', 60)[0].have, 53)
  assert.equal(allocate(lots, 'CAM-IN3', 60), null)
  const a = allocate(lots, 'CAM-IN3', 5)
  assert.deepEqual(a.issued.filter((x) => x.item === 'SOC-1106').map((x) => [x.lot, x.qty]), [['A', 3], ['B', 2]])
  const wo = { product: 'CAM-IN3', issued: a.issued }
  assert.deepEqual([2, 3].map((i) => lotsOfUnit(wo, i)[0].lots[0]), ['A', 'B'])
})
const unit = (at) => ({ id: 'u', no: 1, wo: 'w', index: 0, product: 'CAM-OUT3', status: 'Đang làm', at, sn: null, log: [] })
test('Thực thi: chặn nhảy trạm, đo ngoài ngưỡng là trượt, SN chỉ cấp khi FCT đạt', () => {
  assert.throws(() => applyResult(unit('SPI'), 'AOI', { pass: true, values: {} }), /Sai trạm/)
  const bad = applyResult(unit('ASSY'), 'ASSY', { pass: true, values: { leak: 80 } })
  assert.equal(bad.status, 'Chờ xử lý')
  assert.equal(rework(bad, {}).at, 'ASSY')
  assert.equal(applyResult(unit('ASSY'), 'ASSY', { pass: true, values: {} }).status, 'Chờ xử lý') // thiếu số đo
  assert.equal(applyResult(unit('FCT'), 'FCT', { pass: false, values: { amp: 300 } }).sn, null)
  assert.equal(applyResult(unit('FCT'), 'FCT', { pass: true, values: { amp: 300 } }).sn, 'SN000001')
})
test('Dự báo: xu hướng tuyến tính, không dự báo khi thiếu căn cứ', () => {
  assert.equal(daysToLimit([1, 2, 3, 4, 5, 6, 7, 8], 10), 2)
  assert.equal(daysToLimit([1, 2, 3], 10), null)
  assert.equal(daysToLimit([5, 5, 5, 5, 5, 5, 5, 5], 10), null)
  assert.equal(daysToLimit([11], 10), 0)
})
test('Dữ liệu mẫu nhất quán và mô phỏng chạy hết lệnh', () => {
  let s = seedState(NOW)
  assert.equal(JSON.stringify(s), JSON.stringify(seedState(NOW)))
  for (const l of s.lots) assert.ok(l.left >= 0)
  for (let i = 0; i < 500; i++) s = tick(s, { seed: i, at: NOW })
  for (const id of ['WO-001', 'WO-002', 'WO-003']) assert.equal(s.orders.find((o) => o.id === id).status, 'Chờ OQC')
  for (const u of s.units) {
    assert.ok(['Hoàn thành', 'Loại bỏ'].includes(u.status))
    if (u.status === 'Hoàn thành') for (const st of routeOf(u.product)) assert.ok(u.log.some((r) => r.st === st.id && r.ok), `${u.id} thiếu ${st.id}`)
  }
  const sns = s.units.filter((u) => u.sn).map((u) => u.sn)
  assert.equal(new Set(sns).size, sns.length)
  assert.ok(lineFpy(s.units) > 0.5 && lineFpy(s.units) < 1)
  s = reducer(s, { type: 'order/oqc', id: 'WO-001', found: { critical: 1 }, at: NOW })
  assert.equal(s.orders.find((o) => o.id === 'WO-001').status, 'Giữ lô')
})
test('Sự cố máy: vượt ngưỡng → tự dừng → bảo trì xong chạy lại', () => {
  let s = reducer(seedState(NOW), { type: 'machine/fault', id: 'M-RFL' })
  for (let i = 0; i < 12; i++) s = tick(s, { seed: i, at: NOW })
  const m = () => s.machines.find((x) => x.id === 'M-RFL')
  assert.equal(m().status, 'Dừng')
  assert.ok(s.alerts.some((a) => a.machine === 'M-RFL' && a.level === 'Dừng máy' && a.open))
  s = reducer(s, { type: 'maint/create', machine: 'M-RFL', kind: 'Sửa chữa', reason: '', at: NOW })
  s = reducer(s, { type: 'maint/done', id: s.maint[0].id, at: NOW })
  assert.equal(m().status, 'Chạy')
  assert.ok(STATIONS.length === 12)
})
