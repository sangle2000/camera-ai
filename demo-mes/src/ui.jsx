import { AlertTriangle, CheckCircle2, CircleDashed, Clock, OctagonX, Play } from 'lucide-react'

export const pct = (v, dp = 1) => (v == null ? '–' : `${(v * 100).toFixed(dp).replace('.', ',')}%`)
export const num = (v) => (v == null ? '–' : Number(v).toLocaleString('vi-VN', { maximumFractionDigits: 2 }))
export const day = (t) => new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' })
export const time = (t) => new Date(t).toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })

const TONE = {
  'Đạt': 'good', 'Hoàn thành': 'good', 'Chạy': 'good', 'Xong': 'good', 'Ổn': 'good',
  'Đang chạy': 'info', 'Đang làm': 'info',
  'Chờ IQC': 'warn', 'Chờ OQC': 'warn', 'Chờ xử lý': 'warn', 'Lên lịch': 'warn', 'Cảnh báo': 'warn', 'Mở': 'warn', 'Sắp thiếu': 'warn',
  'Loại': 'bad', 'Loại bỏ': 'bad', 'Dừng': 'bad', 'Dừng máy': 'bad', 'Khẩn': 'bad', 'Giữ lô': 'bad', 'Không đạt': 'bad',
}
const ICON = { good: CheckCircle2, info: Play, warn: AlertTriangle, bad: OctagonX, idle: CircleDashed }
export function Status({ v }) {
  const tone = TONE[v] || 'idle'
  const I = v.startsWith('Chờ') ? Clock : ICON[tone]
  return <span className={`status ${tone}`}><I size={14} aria-hidden />{v}</span>
}
export const Page = ({ title, lead, actions, children }) => (
  <main className="page"><header className="page-head"><div><h1>{title}</h1>{lead && <p>{lead}</p>}</div>{actions}</header>{children}</main>
)
export const Panel = ({ title, note, actions, children, className = '' }) => (
  <section className={`panel ${className}`}>
    {title && <div className="panel-head"><div><h2>{title}</h2>{note && <p>{note}</p>}</div>{actions}</div>}{children}
  </section>
)
export const Kpi = ({ label, value, sub }) => <div className="kpi"><span>{label}</span><strong>{value}</strong><small>{sub}</small></div>
export const Empty = ({ children }) => <p className="empty">{children}</p>
export const Table = ({ head, children }) => (
  <div className="scroll"><table><thead><tr>{head.map((h, i) => <th key={i} className={h.length > 1 && h.startsWith("#") ? "n" : ""}>{h.length > 1 ? h.replace("#", "") : h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
)
export const Bar = ({ v, tone = '' }) => <span className={`bar ${tone}`} role="img" aria-label={pct(v, 0)}><i style={{ width: `${Math.min(100, v * 100)}%` }} /></span>
export const Tip = ({ active, payload, render }) => (active && payload?.length ? <div className="tip">{render(payload[0].payload)}</div> : null)

export const BLUE = '#257de0'
export const axis = { tick: { fill: '#666666', fontSize: 12 }, axisLine: { stroke: '#c2c2c2' }, tickLine: false }
export const GRID = '#e7e7e7'

export function DefectInputs({ plan, found, setFound }) {
  return <div className="aql">{[['critical', 'Nghiêm trọng'], ['major', 'Lớn (AQL 0,65)'], ['minor', 'Nhỏ (AQL 1,5)']].map(([k, label]) => (
    <label key={k}><span>{label}</span><small>Kiểm {plan[k].n} mẫu, nhận khi ≤ {plan[k].ac} lỗi</small>
      <input type="number" min="0" max={plan[k].n} value={found[k]} onChange={(e) => setFound({ ...found, [k]: Math.max(0, Math.floor(+e.target.value || 0)) })} /></label>
  ))}</div>
}
