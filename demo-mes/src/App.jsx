import { useEffect } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Activity, Boxes, ClipboardList, Gauge, Pause, Play, RotateCcw, Route as RouteIcon, ScanLine, ShieldCheck, Workflow, Wrench } from 'lucide-react'
import { useStore } from './store.jsx'
import Overview from './pages/Overview.jsx'
import Orders from './pages/Orders.jsx'
import Stations from './pages/Stations.jsx'
import Trace from './pages/Trace.jsx'
import Materials from './pages/Materials.jsx'
import Quality from './pages/Quality.jsx'
import Machines from './pages/Machines.jsx'
import Maintenance from './pages/Maintenance.jsx'
import Process from './pages/Process.jsx'

const NAV = [
  ['/', 'Tổng quan', Gauge, Overview], ['/lenh', 'Lệnh sản xuất', ClipboardList, Orders], ['/tram', 'Trạm thao tác', ScanLine, Stations],
  ['/truy-xuat', 'Truy xuất', RouteIcon, Trace], ['/vat-tu', 'Vật tư và IQC', Boxes, Materials], ['/chat-luong', 'Chất lượng', ShieldCheck, Quality],
  ['/may', 'Giám sát máy', Activity, Machines], ['/bao-tri', 'Bảo trì', Wrench, Maintenance], ['/quy-trinh', 'Quy trình', Workflow, Process],
]

export default function App() {
  const { s, dispatch, reset } = useStore()
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  const open = s.alerts.filter((a) => a.open).length
  return (
    <div className="shell">
      <aside>
        <div className="brand">MES Camera AI<small>Bản demo, dữ liệu mô phỏng</small></div>
        <nav>{NAV.map(([to, label, I]) => (
          <NavLink key={to} to={to} end={to === '/'}><I size={18} aria-hidden />{label}{to === '/may' && open > 0 && <b aria-label={`${open} cảnh báo`}>{open}</b>}</NavLink>
        ))}</nav>
        <div className="sim">
          <span>{s.running ? 'Dây chuyền đang mô phỏng' : 'Mô phỏng tạm dừng'}<small>1 nhịp 2 giây = 1 phút sản xuất</small></span>
          <button onClick={() => dispatch({ type: 'sim', on: !s.running })}>{s.running ? <><Pause size={15} />Tạm dừng</> : <><Play size={15} />Chạy tiếp</>}</button>
          <button onClick={reset}><RotateCcw size={15} />Dữ liệu ban đầu</button>
        </div>
      </aside>
      <Routes>
        {NAV.map(([to, , , P]) => <Route key={to} path={to === '/truy-xuat' ? '/truy-xuat/:q?' : to} element={<P />} />)}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}
