import { useState } from 'react'
import { BOM, DEFECTS, PRODUCTS, item, measOf, product, routeOf } from '../domain/catalog.js'
import { Page, Panel, Table, num } from '../ui.jsx'

const lim = (m) => `${m.label}: ${m.lo != null && m.hi != null ? `${num(m.lo)}–${num(m.hi)}` : m.lo != null ? `≥ ${num(m.lo)}` : `≤ ${num(m.hi)}`} ${m.unit}`
export default function Process() {
  const [pid, setPid] = useState('CAM-IN3')
  const p = product(pid)
  const route = routeOf(pid)
  const neck = route.reduce((a, b) => (b.cycle > a.cycle ? b : a))
  return (
    <Page title="Quy trình công nghệ" lead={`${p.phase}. ${p.name}, chip ${p.soc}: ${route.length} trạm, giữa hai cửa kiểm IQC và OQC.`} actions={<label className="pick">Sản phẩm<select value={pid} onChange={(e) => setPid(e.target.value)}>{PRODUCTS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}>
      <Panel title="Các trạm theo thứ tự" note={`Nút thắt là ${neck.name} (${neck.cycle} giây), tức tối đa ${Math.floor(3600 / neck.cycle)} sản phẩm mỗi giờ. ${p.bga ? '' : 'Chip QFN nên không cần X-ray.'}`}>
        <Table head={['#', 'Trạm', '#Chu kỳ (giây)', 'Kiểm soát', 'Lỗi thường gặp']}>{route.map((s, i) => <tr key={s.id} className={s === neck ? 'on' : ''}><td>{i + 1}</td><td><strong>{s.name}</strong><p>{s.why}</p></td><td className="n">{s.cycle}</td><td>{measOf(s, pid).map((m) => <p key={m.key}>{lim(m)}</p>)}</td><td>{s.defects.map((d) => DEFECTS[d].name).join('; ')}</td></tr>)}</Table>
      </Panel>
      <Panel title="Định mức vật tư cho 1 sản phẩm"><Table head={['Mã', 'Vật tư', '#Số lượng']}>{Object.entries(BOM[pid]).map(([i, n]) => <tr key={i}><td>{i}</td><td>{item(i).name}</td><td className="n">{n}</td></tr>)}</Table></Panel>
      <p className="hint">Thứ tự trạm lấy từ báo cáo tuần 2. Chu kỳ và ngưỡng đo là giá trị giả định cho demo, cần thay bằng số đo ở giai đoạn PVT.</p>
    </Page>
  )
}
