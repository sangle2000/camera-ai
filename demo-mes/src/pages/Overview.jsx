import { Link } from 'react-router-dom'
import { MACHINES, STATIONS, byId, product } from '../domain/catalog.js'
import { lineFpy, oee } from '../domain/logic.js'
import { useStore } from '../store.jsx'
import { Bar, Empty, Kpi, Page, Panel, Status, Table, day, num, pct, time } from '../ui.jsx'

export default function Overview() {
  const { s } = useStore()
  const active = s.orders.filter((o) => o.status === 'Đang chạy')
  const done = s.units.filter((u) => u.status === 'Hoàn thành').length
  const wip = s.units.filter((u) => u.status === 'Đang làm').length
  const held = s.units.filter((u) => u.status === 'Chờ xử lý').length
  const used = s.machines.filter((m) => m.planned > 0)
  // OEE của dây chuyền lấy theo trạm có thời gian chu kỳ dài nhất (nút thắt)
  const neck = [...used].sort((a, b) => b.ideal - a.ideal)[0]
  const o = neck && oee(neck)
  const zones = [...new Set(STATIONS.map((x) => x.zone))]
  const alerts = s.alerts.filter((a) => a.open)
  return (
    <Page title="Tổng quan dây chuyền" lead={`${active.length} lệnh đang chạy, ${wip} sản phẩm trên chuyền`}>
      <div className="kpis">
        <Kpi label="Đã hoàn thành" value={num(done)} sub="sản phẩm qua hết các trạm" />
        <Kpi label="Đạt ngay lần đầu (FPY)" value={pct(lineFpy(s.units))} sub="không phải sửa ở bất kỳ trạm nào" />
        <Kpi label="OEE tại nút thắt" value={pct(o?.oee)} sub={neck ? `${byId(MACHINES, neck.id).name}; chuẩn thế giới 85%` : ''} />
        <Kpi label="Chờ xử lý lỗi" value={num(held)} sub={held ? <Link to="/chat-luong">Mở danh sách lỗi</Link> : 'không có hàng đang giữ'} />
      </div>
      <Panel title="Sơ đồ dây chuyền" note="Số trong ô là sản phẩm đang chờ hoặc đang làm tại trạm.">
        <div className="line">{zones.map((z) => (
          <div className="zone" key={z}><h3>{z}</h3><div>{STATIONS.filter((x) => x.zone === z).map((x) => {
            const m = byId(s.machines, x.machine)
            const q = s.units.filter((u) => u.at === x.id && u.status === 'Đang làm').length
            return <Link key={x.id} to={`/tram?t=${x.id}`} className={`node ${m.status === 'Chạy' ? '' : 'down'}`}><strong>{q}</strong><span>{x.name}</span>{m.status !== 'Chạy' && <Status v={m.status} />}</Link>
          })}</div></div>
        ))}</div>
      </Panel>
      <div className="cols">
        <Panel title="Lệnh sản xuất">
          <Table head={['Lệnh', 'Sản phẩm', 'Tiến độ', 'Hạn', 'Trạng thái']}>{s.orders.map((w) => {
            const d = s.units.filter((u) => u.wo === w.id && u.status === 'Hoàn thành').length
            return <tr key={w.id}><td><Link to={`/lenh?wo=${w.id}`}>{w.id}</Link></td><td>{product(w.product).name}</td><td className="prog"><Bar v={d / w.qty} />{d}/{w.qty}</td><td>{day(w.due)}</td><td><Status v={w.status} /></td></tr>
          })}</Table>
        </Panel>
        <Panel title="Cảnh báo đang mở">
          {alerts.length ? <ul className="list">{alerts.slice(0, 6).map((a) => <li key={a.id}><Status v={a.level} /><div><Link to="/may">{byId(MACHINES, a.machine).name}</Link><p>{a.text}</p><small>{time(a.at)}</small></div></li>)}</ul>
            : <Empty>Không có cảnh báo. Vào Giám sát máy để tạo thử một sự cố.</Empty>}
        </Panel>
      </div>
    </Page>
  )
}
