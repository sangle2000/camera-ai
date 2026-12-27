import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar as RBar, BarChart, CartesianGrid, LabelList, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { DEFECTS, station } from '../domain/catalog.js'
import { lineFpy, pareto, stationYield } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { BLUE, Empty, GRID, Kpi, Page, Panel, Status, Table, Tip, axis, num, pct } from '../ui.jsx'

export default function Quality() {
  const { s, dispatch } = useStore()
  const [wo, setWo] = useState('')
  const units = s.units.filter((u) => !wo || u.wo === wo)
  const ps = pareto(units)
  const ys = stationYield(units).filter((y) => y.first)
  const held = units.filter((u) => u.status === 'Chờ xử lý')
  const scrap = units.filter((u) => u.status === 'Loại bỏ').length
  const mtf = units.flatMap((u) => u.log.filter((r) => r.st === 'AA' && r.values?.mtfE != null).map((r) => ({ at: r.at, id: u.sn || u.id, v: r.values.mtfE }))).sort((a, b) => a.at - b.at).slice(-60).map((x, i) => ({ ...x, i: i + 1 }))
  const worst = [...ys].sort((a, b) => a.fpy - b.fpy)[0]
  return (
    <Page title="Quản lý chất lượng" lead="Lỗi nào nhiều nhất, trạm nào sinh lỗi, hàng nào đang bị giữ." actions={<label className="pick">Lệnh<select value={wo} onChange={(e) => setWo(e.target.value)}><option value="">Tất cả</option>{s.orders.filter((o) => o.startedAt).map((o) => <option key={o.id}>{o.id}</option>)}</select></label>}>
      <div className="kpis">
        <Kpi label="FPY toàn tuyến" value={pct(lineFpy(units))} sub="đạt mọi trạm ngay lần đầu" />
        <Kpi label="Trạm yếu nhất" value={worst ? pct(worst.fpy) : '–'} sub={worst?.name} />
        <Kpi label="Lượt lỗi" value={num(ps.reduce((a, p) => a + p.n, 0))} sub="tính cả lỗi lặp lại" />
        <Kpi label="Loại bỏ" value={num(scrap)} sub="sản phẩm" />
      </div>
      <Panel title={`Hàng đang giữ (${held.length})`} note="Sửa lại sẽ đưa sản phẩm về đúng trạm phát sinh lỗi.">{held.length ? <Table head={['Sản phẩm', 'Phát hiện tại', 'Lỗi', 'Mức', 'Quay về', '']}>{held.map((u) => { const r = u.log.at(-1); const d = DEFECTS[r.defect]; return <tr key={u.id}><td><Link to={`/truy-xuat/${u.sn || u.id}`}>{u.sn || u.id}</Link></td><td>{station(r.st).name}</td><td>{d.name}</td><td>{d.sev}</td><td>{station(d.repair).name}</td><td className="acts"><button onClick={() => dispatch({ type: 'unit/rework', unit: u.id })}>Sửa lại</button><button className="danger" onClick={() => dispatch({ type: 'unit/scrap', unit: u.id })}>Loại bỏ</button></td></tr> })}</Table> : <Empty>Không có hàng bị giữ.</Empty>}</Panel>
      <div className="cols even">
        <Panel title="Lỗi theo số lượt" note="Xếp từ nhiều đến ít.">{ps.length ? <ResponsiveContainer width="100%" height={Math.max(160, Math.min(8, ps.length) * 34 + 20)}><BarChart data={ps.slice(0, 8)} layout="vertical" margin={{ left: 0, right: 36 }}>
          <XAxis type="number" hide /><YAxis type="category" dataKey="name" width={176} {...axis} /><Tooltip cursor={{ fill: '#f3f5f7' }} content={<Tip render={(p) => <><b>{p.name}</b><br />{p.n} lượt, mức {p.sev.toLowerCase()}<br />Lũy kế {pct(p.cum, 0)}</>} />} />
          <RBar dataKey="n" fill={BLUE} barSize={16} radius={[0, 4, 4, 0]} isAnimationActive={false}><LabelList dataKey="n" position="right" fill="#191919" fontSize={12} /></RBar></BarChart></ResponsiveContainer> : <Empty>Chưa ghi nhận lỗi.</Empty>}</Panel>
        <Panel title="FPY theo trạm" note="Tỷ lệ đạt ở lần kiểm đầu tiên."><Table head={['Trạm', '#Lần đầu', '#Đạt', '#FPY']}>{ys.map((y) => <tr key={y.id}><td>{y.name}</td><td className="n">{y.first}</td><td className="n">{y.pass}</td><td className="n">{pct(y.fpy)}</td></tr>)}</Table></Panel>
      </div>
      <Panel title="Độ nét góc sau chỉnh nét" note="60 lần đo gần nhất tại trạm lắp ống kính. Đường ngang là giới hạn dưới 0,30.">{mtf.length > 1 ? <ResponsiveContainer width="100%" height={220}><LineChart data={mtf} margin={{ left: -10, right: 16, top: 8 }}>
        <CartesianGrid vertical={false} stroke={GRID} /><XAxis dataKey="i" {...axis} minTickGap={24} /><YAxis domain={[0.25, 0.5]} ticks={[0.25, 0.3, 0.35, 0.4, 0.45, 0.5]} tickFormatter={num} {...axis} axisLine={false} />
        <Tooltip content={<Tip render={(p) => <><b>{p.id}</b><br />Độ nét góc {num(p.v)}</>} />} /><ReferenceLine y={0.3} stroke="#dc3c3d" strokeDasharray="4 3" />
        <Line dataKey="v" stroke={BLUE} strokeWidth={2} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} /></LineChart></ResponsiveContainer> : <Empty>Chưa đủ số đo.</Empty>}</Panel>
    </Page>
  )
}
