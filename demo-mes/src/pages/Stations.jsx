import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { DEFECTS, STATIONS, byId, measOf, station } from '../domain/catalog.js'
import { failedMeasures, inLimits } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { Empty, Page, Panel, Status, num } from '../ui.jsx'

const range = (m) => (m.lo != null && m.hi != null ? `${num(m.lo)}–${num(m.hi)}` : m.lo != null ? `≥ ${num(m.lo)}` : `≤ ${num(m.hi)}`) + (m.unit ? ` ${m.unit}` : '')

function Work({ st, unit }) {
  const { dispatch } = useStore()
  const ms = measOf(st, unit.product)
  const [vals, setVals] = useState({})
  const [defect, setDefect] = useState(st.defects[0])
  const nums = Object.fromEntries(ms.map((m) => [m.key, vals[m.key] === '' || vals[m.key] == null ? NaN : Number(vals[m.key])]))
  const filled = ms.every((m) => Number.isFinite(nums[m.key]))
  const bad = filled ? failedMeasures(st, unit.product, nums) : []
  const send = (pass) => dispatch({ type: 'unit/record', unit: unit.id, station: st.id, result: { pass, values: nums, defect: pass ? undefined : defect } })
  return (
    <div className="work">
      <p className="big">{unit.sn || unit.id}<small>{unit.wo}{unit.sn ? `, bo ${unit.id}` : ', chưa cấp số sê-ri'}</small></p>
      {ms.map((m) => {
        const v = nums[m.key]
        const has = Number.isFinite(v)
        return <label key={m.key} className="meas"><span>{m.label}<small>Cho phép {range(m)}</small></span><input type="number" step="any" value={vals[m.key] ?? ''} onChange={(e) => setVals({ ...vals, [m.key]: e.target.value })} />{has ? <Status v={inLimits(m, v) ? 'Đạt' : 'Không đạt'} /> : <i />}</label>
      })}
      {ms.length === 0 && <p>Trạm này chỉ cần kết luận đạt hoặc lỗi.</p>}
      {ms.length > 0 && !filled && <button onClick={() => setVals(Object.fromEntries(ms.map((m) => [m.key, String(m.mid)])))}>Điền số đo mẫu</button>}
      <div className="row"><button className="primary" disabled={!filled || bad.length > 0} onClick={() => send(true)}>Đạt, chuyển trạm sau</button></div>
      <div className="row"><label>Loại lỗi<select value={defect} onChange={(e) => setDefect(e.target.value)}>{st.defects.map((d) => <option key={d} value={d}>{DEFECTS[d].name}</option>)}</select></label><button className="danger" disabled={!filled} onClick={() => send(false)}>Ghi nhận lỗi</button></div>
    </div>
  )
}

export default function Stations() {
  const { s, dispatch } = useStore()
  const [q, setQ] = useSearchParams()
  const st = station(q.get('t')) || station('AA')
  const queue = s.units.filter((u) => u.at === st.id && u.status === 'Đang làm')
  const m = byId(s.machines, st.machine)
  const unit = byId(queue, q.get('u')) || queue[0]
  return (
    <Page title="Trạm thao tác" lead="Màn hình cho người vận hành: nhận sản phẩm, nhập số đo, hệ thống tự so ngưỡng." actions={<label className="pick">Trạm<select value={st.id} onChange={(e) => setQ({ t: e.target.value })}>{STATIONS.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}>
      {s.running && <div className="notice">Mô phỏng đang tự chuyển sản phẩm qua trạm. Tạm dừng để thao tác tay.<button onClick={() => dispatch({ type: 'sim', on: false })}>Tạm dừng</button></div>}
      <div className="cols">
        <Panel title={st.name} note={st.why} actions={<Status v={m.status} />}>
          {m.status !== 'Chạy' ? <Empty>Máy đang dừng. <Link to="/bao-tri">Xử lý ở mục Bảo trì</Link> trước khi làm tiếp.</Empty>
            : unit ? <Work key={unit.id + unit.log.length} st={st} unit={unit} /> : <Empty>Không có sản phẩm chờ ở trạm này.</Empty>}
        </Panel>
        <Panel title={`Hàng chờ (${queue.length})`}>
          {queue.length ? <ul className="queue">{queue.slice(0, 24).map((u) => <li key={u.id}><button className={u.id === unit?.id ? 'on' : ''} onClick={() => setQ({ t: st.id, u: u.id })}>{u.sn || u.id}</button></li>)}</ul> : <Empty>Hàng chờ trống.</Empty>}
          {queue.length > 24 && <p className="hint">Còn {queue.length - 24} sản phẩm nữa.</p>}
        </Panel>
      </div>
    </Page>
  )
}
