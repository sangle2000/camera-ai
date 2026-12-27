import { useState } from 'react'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MACHINES, byId } from '../domain/catalog.js'
import { daysToLimit, fit, riskOf } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { BLUE, Empty, GRID, Page, Panel, Status, Table, Tip, axis, num, time } from '../ui.jsx'

export default function Maintenance() {
  const { s, dispatch } = useStore()
  const rows = MACHINES.map((k) => { const m = byId(s.machines, k.id); const d = daysToLimit(m.wear, k.wear.limit); return { k, m, d, risk: riskOf(d) } }).sort((a, b) => (a.d ?? 1e9) - (b.d ?? 1e9))
  const [id, setId] = useState(rows[0].k.id)
  const cur = rows.find((r) => r.k.id === id)
  const { k, m, d } = cur
  const f = fit(m.wear)
  const ahead = m.wear.length < 7 || d == null ? 0 : Math.min(d + 3, 45)
  const data = Array.from({ length: m.wear.length + ahead }, (_, i) => ({ i: i - m.wear.length + 1, v: m.wear[i], t: ahead ? f.intercept + f.slope * i : undefined }))
  const open = s.maint.filter((x) => x.status === 'Mở')
  const has = open.some((x) => x.machine === id)
  return (
    <Page title="Bảo trì" lead="Ước tính ngày chỉ số hao mòn chạm ngưỡng, để bảo trì trước khi máy hỏng.">
      <div className="cols">
        <Panel title={`${k.name}: ${k.wear.label.toLowerCase()}`} note={d == null ? 'Cần ít nhất 7 ngày đo và xu hướng tăng rõ để dự báo.' : `Dự kiến chạm ngưỡng ${num(k.wear.limit)} ${k.wear.unit} sau ${d} ngày.`} actions={<Status v={cur.risk} />}>
          <ResponsiveContainer width="100%" height={260}><LineChart data={data} margin={{ left: -6, right: 16, top: 10 }}>
            <CartesianGrid vertical={false} stroke={GRID} /><XAxis dataKey="i" type="number" domain={['dataMin', 'dataMax']} ticks={[-28, -21, -14, -7, 0, 7, 14, 21, 28, 35, 42].filter((t) => t > -m.wear.length && t <= ahead)} {...axis} tickFormatter={(v) => (v === 0 ? 'Hôm nay' : v > 0 ? `+${v}` : v)} /><YAxis domain={[0, Number((k.wear.limit * 1.15).toPrecision(2))]} tickFormatter={num} {...axis} axisLine={false} />
            <Tooltip content={<Tip render={(p) => <><b>{p.i === 0 ? 'Hôm nay' : p.i > 0 ? `${p.i} ngày nữa` : `${-p.i} ngày trước`}</b>{p.v != null && <><br />Đo được {num(p.v)} {k.wear.unit}</>}{p.t != null && <><br />Xu hướng {num(p.t)} {k.wear.unit}</>}</>} />} />
            <ReferenceLine y={k.wear.limit} stroke="#dc3c3d" strokeDasharray="4 3" />
            <Line dataKey="t" stroke="#8a949b" strokeWidth={2} strokeDasharray="2 4" dot={false} isAnimationActive={false} /><Line dataKey="v" stroke={BLUE} strokeWidth={2} dot={m.wear.length < 7} activeDot={{ r: 5 }} isAnimationActive={false} /></LineChart></ResponsiveContainer>
          <ul className="legend"><li><i style={{ background: BLUE }} />Đo hằng ngày</li><li><i className="dots" />Đường xu hướng</li><li><i className="lim" />Ngưỡng bảo trì</li></ul>
          <div className="row"><button className="primary" disabled={has} onClick={() => dispatch({ type: 'maint/create', machine: id, kind: 'Dự phòng', reason: d == null ? 'Bảo trì chủ động' : `${k.wear.label} dự kiến chạm ngưỡng sau ${d} ngày` })}>{has ? 'Đã có phiếu mở' : 'Tạo phiếu bảo trì'}</button></div>
        </Panel>
        <Panel title={`Phiếu đang mở (${open.length})`}>{open.length ? <ul className="list">{open.map((x) => <li key={x.id}><div><strong>{x.id}, {byId(MACHINES, x.machine).name}</strong><p>{x.kind}: {x.reason}</p><small>{time(x.at)}</small></div><button onClick={() => dispatch({ type: 'maint/done', id: x.id })}>Hoàn tất</button></li>)}</ul> : <Empty>Không có phiếu nào đang mở.</Empty>}</Panel>
      </div>
      <Panel title="Thứ tự ưu tiên" note="Dự báo dùng hồi quy tuyến tính trên 30 ngày đo mô phỏng."><Table head={['Máy', 'Chỉ số hao mòn', '#Hiện tại', '#Ngưỡng', '#Còn (ngày)', 'Mức']}>{rows.map((r) => <tr key={r.k.id} className={r.k.id === id ? 'on' : ''}><td><button className="link" onClick={() => setId(r.k.id)}>{r.k.name}</button></td><td>{r.k.wear.label}</td><td className="n">{num(r.m.wear.at(-1))} {r.k.wear.unit}</td><td className="n">{num(r.k.wear.limit)}</td><td className="n">{r.d ?? '–'}</td><td><Status v={r.risk} /></td></tr>)}</Table></Panel>
      {s.maint.some((x) => x.status === 'Xong') && <Panel title="Đã hoàn tất"><Table head={['Phiếu', 'Máy', 'Loại', 'Lý do', 'Xong lúc']}>{s.maint.filter((x) => x.status === 'Xong').map((x) => <tr key={x.id}><td>{x.id}</td><td>{byId(MACHINES, x.machine).name}</td><td>{x.kind}</td><td>{x.reason}</td><td>{time(x.doneAt)}</td></tr>)}</Table></Panel>}
    </Page>
  )
}
