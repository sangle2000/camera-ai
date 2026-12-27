import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { DEFECTS, byId, item, measOf, product, station } from '../domain/catalog.js'
import { lotsOfUnit } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { Empty, Page, Panel, Status, Table, num, time } from '../ui.jsx'

function Unit({ u }) {
  const { s } = useStore()
  const wo = byId(s.orders, u.wo)
  return <div className="cols">
    <Panel title={u.sn || u.id} note={product(u.product).name} actions={<Status v={u.status} />}>
      <dl className="facts"><div><dt>Mã bo</dt><dd>{u.id}</dd></div><div><dt>MAC</dt><dd>{u.mac || 'chưa cấp'}</dd></div><div><dt>Lệnh</dt><dd><Link to={`/lenh?wo=${u.wo}`}>{u.wo}</Link></dd></div><div><dt>Đang ở</dt><dd>{u.at ? station(u.at).name : 'đã rời chuyền'}</dd></div></dl>
      <h3>Linh kiện bên trong</h3>
      <Table head={['Vật tư', 'Lô', 'Nhà cung cấp']}>{lotsOfUnit(wo, u.index).map((x) => <tr key={x.item}><td>{item(x.item).name}</td><td>{x.lots.map((l) => <Link key={l} to={`/truy-xuat/${l}`}>{l} </Link>)}</td><td>{x.lots.map((l) => byId(s.lots, l).supplier).join(', ')}</td></tr>)}</Table>
    </Panel>
    <Panel title="Lịch sử qua trạm">{u.log.length ? <ol className="timeline">{u.log.map((r, i) => <li key={i} className={r.ok === false ? 'bad' : ''}>
      <div><strong>{station(r.st).name}</strong>{r.ok != null && <Status v={r.ok ? 'Đạt' : 'Không đạt'} />}</div>
      <p>{r.note || (r.defect && DEFECTS[r.defect].name)}{r.values && measOf(station(r.st), u.product).map((m) => <span key={m.key}>{m.label}: {num(r.values[m.key])} {m.unit}</span>)}</p><small>{time(r.at)}, {r.by}</small></li>)}</ol> : <Empty>Chưa qua trạm nào.</Empty>}</Panel>
  </div>
}
function Lot({ l }) {
  const { s } = useStore()
  const orders = Object.fromEntries(s.orders.map((o) => [o.id, o]))
  const hit = s.units.filter((u) => lotsOfUnit(orders[u.wo], u.index).some((x) => x.lots.includes(l.id)))
  return <Panel title={`${l.id}: ${item(l.item).name}`} note={`${l.supplier}, nhận ${num(l.qty)}, còn ${num(l.left)}`} actions={<Status v={l.status} />}>
    <p><strong>{hit.length} sản phẩm</strong> dùng linh kiện của lô này. Đây là danh sách cần khoanh vùng nếu lô có vấn đề.</p>
    {hit.length > 0 && <Table head={['Sản phẩm', 'Lệnh', 'Trạng thái']}>{hit.slice(0, 100).map((u) => <tr key={u.id}><td><Link to={`/truy-xuat/${u.sn || u.id}`}>{u.sn || u.id}</Link></td><td>{u.wo}</td><td><Status v={u.status} /></td></tr>)}</Table>}
    {hit.length > 100 && <p className="hint">Hiện 100 dòng đầu.</p>}
  </Panel>
}
export default function Trace() {
  const { s } = useStore()
  const { q = '' } = useParams()
  const go = useNavigate()
  const [text, setText] = useState('')
  const k = q.trim().toUpperCase()
  const u = k && s.units.find((x) => x.sn === k || x.id === k || x.mac === k)
  const l = k && s.lots.find((x) => x.id === k)
  const sample = s.units.find((x) => x.sn && x.log.some((r) => r.defect)) || s.units.find((x) => x.sn)
  return (
    <Page title="Truy xuất nguồn gốc" lead="Từ sản phẩm tra ra lô linh kiện, hoặc từ lô linh kiện tra ra mọi sản phẩm bị ảnh hưởng.">
      <form className="search" onSubmit={(e) => { e.preventDefault(); if (text.trim()) go(`/truy-xuat/${encodeURIComponent(text.trim())}`) }}><input aria-label="Mã cần tra" placeholder="Số sê-ri, mã bo, MAC hoặc mã lô" value={text} onChange={(e) => setText(e.target.value)} /><button className="primary">Tra cứu</button></form>
      {u ? <Unit u={u} /> : l ? <Lot l={l} /> : <Panel><Empty>{k ? `Không tìm thấy “${q}”. ` : ''}Thử {sample && <Link to={`/truy-xuat/${sample.sn}`}>{sample.sn}</Link>} hoặc <Link to={`/truy-xuat/${s.lots.find((x) => x.item === 'SEN-3336').id}`}>một lô cảm biến SC3336</Link>.</Empty></Panel>}
    </Page>
  )
}
