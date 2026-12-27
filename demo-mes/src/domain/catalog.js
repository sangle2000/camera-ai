// Danh mục gốc. Trình tự trạm lấy từ báo cáo tuần 2, mục 1c.
// Ngưỡng đo, thời gian chu kỳ, tồn kho là GIẢ ĐỊNH cho demo, chưa phải số đo tại nhà máy.

export const PRODUCTS = [
  { id: 'CAM-IN3', name: 'Camera AI trong nhà 3MP', phase: 'Sản phẩm chính', soc: 'RV1106G3 (QFN)', bga: false, sealed: false },
  { id: 'CAM-OUT3', name: 'Camera AI ngoài trời 3MP', phase: 'Hướng phát triển', soc: 'RV1106G3 (QFN)', bga: false, sealed: true },
  { id: 'CAM-PRO4', name: 'Camera AI 4MP đọc biển số', phase: 'Minh họa tuyến có X-ray', soc: 'RV1126B (BGA)', bga: true, sealed: true },
]

export const STATIONS = [
  { id: 'SPI', name: 'In kem hàn, SPI', zone: 'SMT', cycle: 32, machine: 'M-PRN',
    why: 'Soi lớp kem hàn ngay sau khi in, trước khi gắn linh kiện.',
    meas: [{ key: 'paste', label: 'Thể tích kem hàn', unit: '%', lo: 70, hi: 130, mid: 100, sd: 6 }],
    defects: ['PASTE'] },
  { id: 'REFLOW', name: 'Gắn linh kiện, hàn reflow', zone: 'SMT', cycle: 40, machine: 'M-RFL',
    why: 'Nhiệt độ đỉnh quyết định chất lượng mối hàn.',
    meas: [{ key: 'peak', label: 'Nhiệt độ đỉnh', unit: '°C', lo: 235, hi: 250, mid: 243, sd: 1.6 }],
    defects: ['COLD'] },
  { id: 'AOI', name: 'AOI', zone: 'SMT', cycle: 28, machine: 'M-AOI',
    why: 'Phát hiện linh kiện lệch, thiếu, ngược chiều, cầu hàn.', meas: [], defects: ['SHIFT', 'BRIDGE', 'MISSING'] },
  { id: 'XRAY', name: 'X-ray mối hàn BGA', zone: 'SMT', cycle: 45, machine: 'M-XRY', only: (p) => p.bga,
    why: 'Chỉ áp dụng cho chip BGA: mắt và AOI không thấy mối hàn dưới chip.',
    meas: [{ key: 'void', label: 'Rỗ khí mối hàn', unit: '%', hi: 25, mid: 11, sd: 4 }], defects: ['VOID'] },
  { id: 'THT', name: 'Cắm xuyên lỗ, hàn chọn lọc', zone: 'SMT', cycle: 38, machine: 'M-SEL',
    why: 'Cổng nối và tụ lớn.', meas: [], defects: ['BRIDGE', 'COLD'] },
  { id: 'FCT', name: 'ICT/FCT, nạp firmware, ghi SN', zone: 'Kiểm tra bo', cycle: 48, machine: 'M-FCT', assignsSn: true,
    why: 'Bo đạt mới được cấp số sê-ri và MAC.',
    meas: [{ key: 'amp', label: 'Dòng tiêu thụ', unit: 'mA', lo: 180, hi: 420, mid: 300, sd: 25 }], defects: ['FW', 'POWER'] },
  { id: 'AA', name: 'Lắp ống kính, chỉnh nét', zone: 'Phòng sạch', cycle: 52, machine: 'M-AAL',
    why: 'Lắp trong phòng sạch để tránh bụi và lệch nét ở góc.',
    meas: [{ key: 'mtfC', label: 'Độ nét tâm', unit: '', lo: 0.45, mid: 0.56, sd: 0.025, dp: 2 },
      { key: 'mtfE', label: 'Độ nét góc', unit: '', lo: 0.3, mid: 0.4, sd: 0.025, dp: 2 }], defects: ['FOCUS', 'DUST'] },
  { id: 'CAL', name: 'Hiệu chuẩn ảnh', zone: 'Phòng sạch', cycle: 42, machine: 'M-CAL',
    why: 'Điểm ảnh lỗi, độ đồng đều sáng, cân bằng trắng.',
    meas: [{ key: 'shade', label: 'Đồng đều sáng', unit: '%', lo: 80, mid: 91, sd: 2.6 }], defects: ['PIXEL', 'DUST'] },
  { id: 'ASSY', name: 'Lắp vỏ, kiểm rò khí', zone: 'Lắp ráp', cycle: 46, machine: 'M-LEK',
    why: 'Bản ngoài trời phải kín nước (IP66/67).',
    meas: [{ key: 'leak', label: 'Độ rò khí', unit: 'Pa', hi: 50, mid: 22, sd: 7, only: (p) => p.sealed }], defects: ['LEAK', 'SCRATCH'] },
  { id: 'BURN', name: 'Chạy lão hóa', zone: 'Lắp ráp', cycle: 30, machine: 'M-BRN',
    why: 'Thực tế 4–24 giờ. Mô phỏng nén lại còn một nhịp.',
    meas: [{ key: 'reboot', label: 'Số lần tự khởi động lại', unit: 'lần', hi: 0, mid: 0, sd: 0, dp: 0 }], defects: ['HANG'] },
  { id: 'FQC', name: 'Kiểm tra chức năng cuối', zone: 'Hoàn thiện', cycle: 50, machine: 'M-FQC',
    why: 'So kết quả AI với bộ ảnh chuẩn, đo FPS, khóa cổng debug.',
    meas: [{ key: 'golden', label: 'Khớp bộ ảnh chuẩn', unit: '%', lo: 95, hi: 100, mid: 98, sd: 0.7 },
      { key: 'fps', label: 'Tốc độ nhận diện', unit: 'fps', lo: 10, mid: 14, sd: 0.8 }], defects: ['AIMIS', 'IRLEAK', 'NET'] },
  { id: 'PACK', name: 'Đóng gói, dán nhãn', zone: 'Hoàn thiện', cycle: 25, machine: 'M-PAK',
    why: 'Nhãn QR gắn với số sê-ri để truy xuất.', meas: [], defects: ['LABEL'] },
]

// repair: trạm mà sản phẩm quay lại sau khi sửa
export const DEFECTS = {
  PASTE: { name: 'Kem hàn thiếu hoặc thừa', sev: 'Lớn', repair: 'SPI' },
  COLD: { name: 'Mối hàn nguội, hở', sev: 'Lớn', repair: 'REFLOW' },
  SHIFT: { name: 'Linh kiện lệch', sev: 'Lớn', repair: 'REFLOW' },
  MISSING: { name: 'Thiếu linh kiện', sev: 'Lớn', repair: 'REFLOW' },
  BRIDGE: { name: 'Cầu hàn', sev: 'Lớn', repair: 'REFLOW' },
  VOID: { name: 'Rỗ khí dưới BGA', sev: 'Lớn', repair: 'REFLOW' },
  FW: { name: 'Lỗi nạp firmware', sev: 'Lớn', repair: 'FCT' },
  POWER: { name: 'Dòng tiêu thụ bất thường', sev: 'Nghiêm trọng', repair: 'FCT' },
  FOCUS: { name: 'Lệch nét', sev: 'Lớn', repair: 'AA' },
  DUST: { name: 'Bụi trên cảm biến, ống kính', sev: 'Lớn', repair: 'AA' },
  PIXEL: { name: 'Điểm ảnh lỗi', sev: 'Lớn', repair: 'CAL' },
  LEAK: { name: 'Hở gioăng, rò khí', sev: 'Nghiêm trọng', repair: 'ASSY' },
  SCRATCH: { name: 'Xước vỏ', sev: 'Nhỏ', repair: 'ASSY' },
  HANG: { name: 'Treo, tự khởi động lại', sev: 'Nghiêm trọng', repair: 'FCT' },
  AIMIS: { name: 'Kết quả AI lệch bộ chuẩn', sev: 'Lớn', repair: 'FCT' },
  IRLEAK: { name: 'Lóa hồng ngoại', sev: 'Lớn', repair: 'ASSY' },
  NET: { name: 'Lỗi mạng', sev: 'Lớn', repair: 'FCT' },
  LABEL: { name: 'Sai nhãn', sev: 'Nhỏ', repair: 'PACK' },
}

export const ITEMS = [
  { id: 'SOC-1106', name: 'SoC Rockchip RV1106G3', min: 150, msl: true },
  { id: 'SOC-1126', name: 'SoC Rockchip RV1126B', min: 60, msl: true },
  { id: 'SEN-3336', name: 'Cảm biến SmartSens SC3336', min: 150, msl: true },
  { id: 'SEN-415', name: 'Cảm biến Sony IMX415', min: 60, msl: true },
  { id: 'LEN-395', name: 'Ống kính 3,95 mm F2.0', min: 80 },
  { id: 'LEN-M12', name: 'Ống kính M12 6 mm', min: 120 },
  { id: 'PCB-A', name: 'Bo mạch trần', min: 200 },
  { id: 'NAND-256', name: 'Flash SPI NAND 256MB', min: 200, msl: true },
  { id: 'IR-850', name: 'LED hồng ngoại 850 nm', min: 600 },
  { id: 'HSG-IN', name: 'Vỏ nhựa trong nhà', min: 80 },
  { id: 'HSG-OUT', name: 'Vỏ thân dài kèm gioăng', min: 120 },
]

export const BOM = {
  'CAM-IN3': { 'SOC-1106': 1, 'SEN-3336': 1, 'LEN-395': 1, 'PCB-A': 1, 'NAND-256': 1, 'HSG-IN': 1 },
  'CAM-OUT3': { 'SOC-1106': 1, 'SEN-3336': 1, 'LEN-M12': 1, 'PCB-A': 1, 'NAND-256': 1, 'IR-850': 4, 'HSG-OUT': 1 },
  'CAM-PRO4': { 'SOC-1126': 1, 'SEN-415': 1, 'LEN-M12': 1, 'PCB-A': 1, 'NAND-256': 1, 'IR-850': 6, 'HSG-OUT': 1 },
}

// signal: tín hiệu thời gian thực; wear: chỉ số hao mòn đo mỗi ngày, limit là ngưỡng phải bảo trì
export const MACHINES = [
  { id: 'M-PRN', name: 'Máy in kem hàn', signal: { label: 'Áp lực dao gạt', unit: 'N', base: 60, sd: 1.2, lo: 50, hi: 70 }, wear: { label: 'Độ mòn dao gạt', unit: 'mm', limit: 0.5, start: 0.12, slope: 0.006 } },
  { id: 'M-RFL', name: 'Lò hàn reflow', signal: { label: 'Nhiệt độ đỉnh', unit: '°C', base: 243, sd: 1, lo: 235, hi: 250 }, wear: { label: 'Rung quạt đối lưu', unit: 'mm/s', limit: 7.1, start: 3.1, slope: 0.115 } },
  { id: 'M-AOI', name: 'Máy AOI', signal: { label: 'Cường độ đèn', unit: '%', base: 92, sd: 0.8, lo: 80, hi: 100 }, wear: { label: 'Suy giảm đèn', unit: '%', limit: 20, start: 5, slope: 0.1 } },
  { id: 'M-XRY', name: 'Máy X-ray', signal: { label: 'Điện áp ống phát', unit: 'kV', base: 90, sd: 0.5, lo: 85, hi: 95 }, wear: { label: 'Giờ phát đã dùng so với định mức', unit: '%', limit: 100, start: 41, slope: 0.3 } },
  { id: 'M-SEL', name: 'Máy hàn chọn lọc', signal: { label: 'Nhiệt độ bể thiếc', unit: '°C', base: 270, sd: 1.2, lo: 260, hi: 280 }, wear: { label: 'Rung bơm thiếc', unit: 'mm/s', limit: 7.1, start: 2.4, slope: 0.03 } },
  { id: 'M-FCT', name: 'Bộ gá ICT/FCT', signal: { label: 'Điện trở tiếp xúc', unit: 'mΩ', base: 45, sd: 3, lo: 0, hi: 90 }, wear: { label: 'Điện trở kim dò', unit: 'mΩ', limit: 90, start: 30, slope: 0.7 } },
  { id: 'M-AAL', name: 'Máy chỉnh nét chủ động', signal: { label: 'Độ ẩm phòng sạch', unit: '%RH', base: 45, sd: 1, lo: 35, hi: 55 }, wear: { label: 'Rung trục chỉnh', unit: 'µm', limit: 5, start: 2, slope: 0.055 } },
  { id: 'M-CAL', name: 'Buồng hiệu chuẩn ảnh', signal: { label: 'Độ sáng nền', unit: 'lux', base: 1000, sd: 6, lo: 950, hi: 1050 }, wear: { label: 'Suy giảm nguồn sáng', unit: '%', limit: 15, start: 3, slope: 0.08 } },
  { id: 'M-LEK', name: 'Máy kiểm rò khí', signal: { label: 'Áp suất thử', unit: 'kPa', base: 20, sd: 0.3, lo: 18, hi: 22 }, wear: { label: 'Mòn gioăng gá', unit: 'mm', limit: 1, start: 0.3, slope: 0.009 } },
  { id: 'M-BRN', name: 'Buồng lão hóa', signal: { label: 'Nhiệt độ buồng', unit: '°C', base: 50, sd: 0.5, lo: 45, hi: 55 }, wear: { label: 'Rung quạt buồng', unit: 'mm/s', limit: 7.1, start: 2, slope: 0.04 } },
  { id: 'M-FQC', name: 'Trạm kiểm tra cuối', signal: { label: 'Độ trễ mạng thử', unit: 'ms', base: 4, sd: 0.4, lo: 0, hi: 10 }, wear: { label: 'Mòn đầu cắm RJ45', unit: '% chu kỳ', limit: 100, start: 35, slope: 0.9 } },
  { id: 'M-PAK', name: 'Máy in nhãn', signal: { label: 'Nhiệt đầu in', unit: '°C', base: 60, sd: 0.8, lo: 50, hi: 70 }, wear: { label: 'Mòn đầu in', unit: '%', limit: 100, start: 22, slope: 0.5 } },
]

export const byId = (list, id) => list.find((x) => x.id === id)
export const product = (id) => byId(PRODUCTS, id)
export const station = (id) => byId(STATIONS, id)
export const item = (id) => byId(ITEMS, id)

export function routeOf(productId) {
  const p = product(productId)
  return STATIONS.filter((s) => !s.only || s.only(p))
}
export function measOf(st, productId) {
  const p = product(productId)
  return st.meas.filter((m) => !m.only || m.only(p))
}
