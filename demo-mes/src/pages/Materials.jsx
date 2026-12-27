import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ITEMS, byId, item } from '../domain/catalog.js'
import { samplingPlan } from '../domain/aql.js'
import { freeStock } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { DefectInputs, Empty, Page, Panel, Status, Table, day, num } from '../ui.jsx'

function Iqc({ l }) {
  const { dispatch } = useStore()
  const [found, setFound] = useState({ critical: 0, major: 0, minor: 0 })
  const [docs, setDocs] = useState(false)
  const plan = samplingPlan(l.qty)
  return <div className="gate"><h3>{l.id}: {item(l.item).name}</h3><p>Lô {num(l.qty)}, mức kiểm tra II, chữ mã {plan.letter} (ISO 2859-1).{item(l.item).msl && ' Linh kiện nhạy ẩm: kiểm tra bao kín và thẻ chỉ thị ẩm.'}</p>
    <label className="check"><input type="checkbox" checked={docs} onChange={(e) => setDocs(e.target.checked)} />Đủ hồ sơ: CoC, mã lô, ngày sản xuất, RoHS/REACH</label>
    <DefectInputs plan={plan} found={found} setFound={setFound} />
    {!docs && <p className="hint">Thiếu hồ sơ thì lô sẽ bị loại.</p>}
    <button className="primary" onClick={() => dispatch({ type: 'lot/iqc', id: l.id, found, docs })}>Kết luận IQC</button></div>
}
export default function Materials() {
  const { s, dispatch } = useStore()
  const [f, setF] = useState({ item: 'PCB-A', qty: 300, supplier: '' })
  const [pick, setPick] = useState(null)
  const [only, setOnly] = useState('')
  const wait = s.lots.filter((l) => l.status === 'Chờ IQC')
  const cur = byId(wait, pick) || wait[0]
  const qty = Math.floor(+f.qty)
  const rows = s.lots.filter((l) => !only || l.item === only)
  return (
    <Page title="Vật tư và IQC" lead="Chỉ lô đạt IQC mới được xuất cho sản xuất.">
      <div className="cols">
        <Panel title={`Chờ kiểm tra đầu vào (${wait.length})`}>{wait.length ? <><ul className="queue">{wait.map((l) => <li key={l.id}><button className={l.id === cur.id ? 'on' : ''} onClick={() => setPick(l.id)}>{l.id}</button></li>)}</ul><Iqc key={cur.id} l={cur} /></> : <Empty>Không còn lô nào chờ kiểm.</Empty>}</Panel>
        <Panel title="Nhận lô mới"><form className="form stack" onSubmit={(e) => { e.preventDefault(); if (qty > 0) { dispatch({ type: 'lot/receive', item: f.item, qty, supplier: f.supplier.trim() }); setF({ ...f, supplier: '' }) } }}>
          <label>Vật tư<select value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })}>{ITEMS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>
          <label>Số lượng<input type="number" min="1" max="100000" required value={f.qty} onChange={(e) => setF({ ...f, qty: e.target.value })} /></label>
          <label>Nhà cung cấp<input required value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })} /></label>
          <button className="primary">Nhận vào khu chờ IQC</button></form></Panel>
      </div>
      <Panel title="Tồn kho khả dụng" note="Chỉ tính lô đã đạt IQC. Mức tối thiểu là giả định cho demo."><Table head={['Mã', 'Vật tư', '#Khả dụng', '#Tối thiểu', 'Tình trạng']}>{ITEMS.map((i) => { const v = freeStock(s.lots, i.id); return <tr key={i.id}><td>{i.id}</td><td>{i.name}</td><td className="n">{num(v)}</td><td className="n">{num(i.min)}</td><td><Status v={v < i.min ? 'Sắp thiếu' : 'Ổn'} /></td></tr> })}</Table></Panel>
      <Panel title="Sổ lô" actions={<label className="pick">Vật tư<select value={only} onChange={(e) => setOnly(e.target.value)}><option value="">Tất cả</option>{ITEMS.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}</select></label>}><Table head={['Lô', 'Vật tư', 'Nhà cung cấp', '#Nhận', '#Còn', 'Ngày nhận', 'Trạng thái']}>{rows.map((l) => <tr key={l.id}><td><Link to={`/truy-xuat/${l.id}`}>{l.id}</Link></td><td>{item(l.item).name}</td><td>{l.supplier}</td><td className="n">{num(l.qty)}</td><td className="n">{num(l.left)}</td><td>{day(l.at)}</td><td><Status v={l.status} /></td></tr>)}</Table></Panel>
    </Page>
  )
}
