import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { MACHINES, STATIONS, byId } from '../domain/catalog.js'
import { oee } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { BLUE, Empty, GRID, Page, Panel, Status, Table, Tip, axis, num, pct, time } from '../ui.jsx'

export default function Machines() {
  const { s, dispatch } = useStore()
  const [id, setId] = useState('M-RFL')
  const spec = byId(MACHINES, id)
  const m = byId(s.machines, id)
  const g = spec.signal
  const span = g.hi - g.lo
  const last = m.live.at(-1)
  const o = oee(m)
  const open = s.maint.find((x) => x.machine === id && x.status === 'Mở')
  return (
    <Page title="Giám sát máy" lead="Tín hiệu cảm biến theo thời gian thực. Vượt ngưỡng 3 lần liên tiếp thì máy tự dừng.">
      <div className="cols">
        <Panel title={spec.name} note={`Phục vụ trạm ${STATIONS.find((x) => x.machine === id).name}`} actions={<Status v={m.status} />}>
          <p className="big">{last ? num(last.v) : '–'} {g.unit}<small>{g.label}, cho phép {num(g.lo)}–{num(g.hi)}</small></p>
          <ResponsiveContainer width="100%" height={230}><LineChart data={m.live} margin={{ left: -6, right: 16, top: 8 }}>
            <CartesianGrid vertical={false} stroke={GRID} /><XAxis dataKey="t" {...axis} minTickGap={40} tickFormatter={(t) => `${t}′`} /><YAxis domain={[(d) => Math.min(d, g.lo - span * 0.1), (d) => Math.max(d, g.hi + span * 0.1)]} tickFormatter={(v) => num(Math.round(v))} {...axis} axisLine={false} />
            <Tooltip content={<Tip render={(p) => <><b>{num(p.v)} {g.unit}</b><br />Phút {p.t}</>} />} />
            <ReferenceLine y={g.hi} stroke="#dc3c3d" strokeDasharray="4 3" /><ReferenceLine y={g.lo} stroke="#dc3c3d" strokeDasharray="4 3" />
            <Line dataKey="v" stroke={BLUE} strokeWidth={2} dot={false} activeDot={{ r: 5 }} isAnimationActive={false} /></LineChart></ResponsiveContainer>
          <dl className="facts"><div><dt>Sẵn sàng</dt><dd>{pct(o.a)}</dd></div><div><dt>Hiệu năng</dt><dd>{pct(o.p)}</dd></div><div><dt>Chất lượng</dt><dd>{pct(o.q)}</dd></div><div><dt>OEE</dt><dd>{pct(o.oee)}</dd></div></dl>
          <div className="row">
            {m.fault || m.status === 'Dừng' ? (open ? <Link className="button" to="/bao-tri">Mở phiếu {open.id}</Link> : <button className="primary" onClick={() => dispatch({ type: 'maint/create', machine: id, kind: 'Sửa chữa', reason: `${g.label} vượt ngưỡng` })}>Tạo phiếu sửa chữa</button>)
              : <button onClick={() => dispatch({ type: 'machine/fault', id })}>Tạo sự cố thử</button>}
            {m.fault && !s.running && <span className="hint">Mô phỏng đang tạm dừng, bấm Chạy tiếp để thấy tín hiệu thay đổi.</span>}
          </div>
        </Panel>
        <Panel title="Cảnh báo">{s.alerts.length ? <ul className="list">{s.alerts.slice(0, 8).map((a) => <li key={a.id} className={a.open ? '' : 'dim'}><Status v={a.level} /><div><button className="link" onClick={() => setId(a.machine)}>{byId(MACHINES, a.machine).name}</button><p>{a.text}</p><small>{time(a.at)}</small></div>{a.open && <button onClick={() => dispatch({ type: 'alert/ack', id: a.id })}>Đã xem</button>}</li>)}</ul> : <Empty>Chưa có cảnh báo.</Empty>}</Panel>
      </div>
      <Panel title="Toàn bộ máy" note="OEE chỉ tính thời gian trạm có việc. Hiệu năng = thời gian chu kỳ chuẩn × số lượng ÷ thời gian chạy."><Table head={['Máy', 'Tín hiệu', '#Hiện tại', '#Sẵn sàng', '#Hiệu năng', '#Chất lượng', '#OEE', 'Trạng thái']}>{MACHINES.map((k) => { const x = byId(s.machines, k.id); const e = oee(x); const none = !x.planned; return (
        <tr key={k.id} className={k.id === id ? 'on' : ''}><td><button className="link" onClick={() => { setId(k.id); window.scrollTo({ top: 0, behavior: 'smooth' }) }}>{k.name}</button></td><td>{k.signal.label}</td><td className="n">{num(x.live.at(-1)?.v)} {k.signal.unit}</td>{none ? <td colSpan="4" className="dim">chưa có việc</td> : <><td className="n">{pct(e.a)}</td><td className="n">{pct(e.p)}</td><td className="n">{pct(e.q)}</td><td className="n">{pct(e.oee)}</td></>}<td><Status v={x.status} /></td></tr>) })}</Table></Panel>
    </Page>
  )
}
