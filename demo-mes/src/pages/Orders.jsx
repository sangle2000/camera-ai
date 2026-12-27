import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { PRODUCTS, byId, item, product, routeOf } from '../domain/catalog.js'
import { samplingPlan } from '../domain/aql.js'
import { lineFpy, shortages } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { Bar, DefectInputs, Page, Panel, Status, Table, day, num, pct } from '../ui.jsx'

const iso = (t) => new Date(t).toISOString().slice(0, 10)
const ZERO = { critical: 0, major: 0, minor: 0 }

function Create({ onDone }) {
  const { s, dispatch } = useStore()
  const [f, setF] = useState({ product: 'CAM-IN3', qty: 50, due: iso(Date.now() + 7 * 864e5) })
  const qty = Math.floor(+f.qty)
  const ok = qty > 0 && qty <= 1000 && f.due
  const miss = ok ? shortages(s.lots, f.product, qty) : []
  return (
    <Panel title="Tạo lệnh sản xuất">
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (ok) { dispatch({ type: 'order/create', product: f.product, qty, due: new Date(f.due).getTime() }); onDone(`WO-${String(s.nextOrder).padStart(3, '0')}`) } }}>
        <label>Sản phẩm<select value={f.product} onChange={(e) => setF({ ...f, product: e.target.value })}>{PRODUCTS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
        <label>Số lượng (1–1000)<input type="number" min="1" max="1000" required value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></label>
        <label>Hạn giao<input type="date" required value={f.due} onChange={(e) => setF({ ...f, due: e.target.value })} /></label>
        <button className="primary" disabled={!ok}>Tạo lệnh</button>
      </form>
      {miss.length > 0 && <p className="hint">Với tồn kho hiện tại, lệnh này còn thiếu {miss.map((m) => `${item(m.item).name} (${num(m.need - m.have)})`).join(', ')}. Vẫn tạo được, nhưng chưa phát hành được.</p>}
    </Panel>
  )
}

function Detail({ w }) {
  const { s, dispatch } = useStore()
  const [found, setFound] = useState(ZERO)
  const units = s.units.filter((u) => u.wo === w.id)
  const good = units.filter((u) => u.status === 'Hoàn thành').length
  const miss = w.status === 'Kế hoạch' ? shortages(s.lots, w.product, w.qty) : []
  const route = routeOf(w.product)
  return (
    <Panel title={`${w.id}: ${product(w.product).name}`} note={`${w.qty} sản phẩm, hạn ${day(w.due)}`} actions={<Status v={w.status} />}>
      {w.status === 'Kế hoạch' && (miss.length ? <>
        <p>Chưa phát hành được vì thiếu vật tư đã đạt IQC:</p>
        <Table head={['Vật tư', '#Cần', '#Có', '#Thiếu']}>{miss.map((m) => <tr key={m.item}><td>{item(m.item).name}</td><td className="n">{num(m.need)}</td><td className="n">{num(m.have)}</td><td className="n">{num(m.need - m.have)}</td></tr>)}</Table>
        <Link className="button" to="/vat-tu">Mở Vật tư và IQC</Link>
      </> : <><p>Đủ vật tư. Phát hành sẽ trừ kho theo nguyên tắc nhập trước xuất trước và đưa {w.qty} sản phẩm vào trạm đầu tiên.</p>
        <button className="primary" onClick={() => dispatch({ type: 'order/release', id: w.id })}>Phát hành lệnh</button></>)}
      {units.length > 0 && <>
        <dl className="facts"><div><dt>Hoàn thành</dt><dd>{good}</dd></div><div><dt>Chờ xử lý</dt><dd>{units.filter((u) => u.status === 'Chờ xử lý').length}</dd></div><div><dt>Loại bỏ</dt><dd>{units.filter((u) => u.status === 'Loại bỏ').length}</dd></div><div><dt>FPY</dt><dd>{pct(lineFpy(units))}</dd></div></dl>
        {w.status === 'Chờ OQC' && <div className="gate"><h3>OQC lấy mẫu xuất xưởng</h3><p>Lô {good} sản phẩm. Nhập số lỗi tìm thấy trong mẫu.</p>
          <DefectInputs plan={samplingPlan(good)} found={found} setFound={setFound} />
          <button className="primary" onClick={() => { dispatch({ type: 'order/oqc', id: w.id, found }); setFound(ZERO) }}>Kết luận lô</button></div>}
        {w.status === 'Giữ lô' && <div className="gate"><p>OQC không đạt. Phân loại lại toàn bộ lô rồi trình kiểm lần nữa.</p><button onClick={() => dispatch({ type: 'order/resubmit', id: w.id })}>Đã phân loại, trình OQC lại</button></div>}
        <h3>Đã qua từng trạm</h3>
        <ul className="steps">{route.map((st) => { const n = units.filter((u) => u.log.some((r) => r.st === st.id && r.ok)).length; return <li key={st.id}><span>{st.name}</span><Bar v={n / w.qty} /><b>{n}</b></li> })}</ul>
        <h3>Lô vật tư đã xuất</h3>
        <Table head={['Vật tư', 'Lô', '#Số lượng']}>{w.issued.map((x) => <tr key={x.lot}><td>{item(x.item).name}</td><td><Link to={`/truy-xuat/${x.lot}`}>{x.lot}</Link></td><td className="n">{num(x.qty)}</td></tr>)}</Table>
      </>}
    </Panel>
  )
}

export default function Orders() {
  const { s } = useStore()
  const [q, setQ] = useSearchParams()
  const [adding, setAdding] = useState(false)
  const w = byId(s.orders, q.get('wo')) || s.orders.findLast((o) => o.status === "Đang chạy") || s.orders[0]
  return (
    <Page title="Lệnh sản xuất" lead="Tạo lệnh, kiểm tra vật tư, phát hành và kết luận OQC." actions={<button className="primary" onClick={() => setAdding(!adding)}>{adding ? 'Đóng' : 'Tạo lệnh'}</button>}>
      {adding && <Create onDone={(id) => { setAdding(false); setQ({ wo: id }) }} />}
      <div className="cols">
        <Panel title="Danh sách lệnh"><Table head={['Lệnh', 'Sản phẩm', '#Số lượng', 'Hạn', 'Trạng thái']}>{s.orders.map((o) => (
          <tr key={o.id} className={o.id === w?.id ? 'on' : ''}><td><button className="link" onClick={() => setQ({ wo: o.id })}>{o.id}</button></td><td>{product(o.product).name}</td><td className="n">{o.qty}</td><td>{day(o.due)}</td><td><Status v={o.status} /></td></tr>
        ))}</Table></Panel>
        {w && <Detail key={w.id} w={w} />}
      </div>
    </Page>
  )
}
