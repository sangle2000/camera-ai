// ISO 2859-1, lấy mẫu một lần, kiểm tra thường, mức II.
const LETTERS = [[8, 'A'], [15, 'B'], [25, 'C'], [50, 'D'], [90, 'E'], [150, 'F'], [280, 'G'], [500, 'H'], [1200, 'J'],
  [3200, 'K'], [10000, 'L'], [35000, 'M'], [150000, 'N'], [500000, 'P'], [Infinity, 'Q']]
const SIZE = { A: 2, B: 3, C: 5, D: 8, E: 13, F: 20, G: 32, H: 50, J: 80, K: 125, L: 200, M: 315, N: 500, P: 800, Q: 1250 }
// Mũi tên trong bảng đã được giải sẵn: [chữ mã dùng thực tế, số chấp nhận Ac]
const PLAN = {
  0.65: { A: ['F', 0], B: ['F', 0], C: ['F', 0], D: ['F', 0], E: ['F', 0], F: ['F', 0], G: ['F', 0], H: ['J', 1], J: ['J', 1],
    K: ['K', 2], L: ['L', 3], M: ['M', 5], N: ['N', 7], P: ['P', 10], Q: ['Q', 14] },
  1.5: { A: ['D', 0], B: ['D', 0], C: ['D', 0], D: ['D', 0], E: ['D', 0], F: ['G', 1], G: ['G', 1], H: ['H', 2], J: ['J', 3],
    K: ['K', 5], L: ['L', 7], M: ['M', 10], N: ['N', 14], P: ['P', 21], Q: ['P', 21] },
}
export const codeLetter = (lot) => LETTERS.find(([max]) => lot <= max)[1]

// AQL theo báo cáo tuần 2: nghiêm trọng 0, lớn 0,65, nhỏ 1,5
export function samplingPlan(lot) {
  const letter = codeLetter(lot)
  const row = (aql) => {
    const [l, ac] = PLAN[aql][letter]
    return { n: Math.min(SIZE[l], lot), ac, re: ac + 1 }
  }
  const major = row(0.65)
  const minor = row(1.5)
  // Lỗi nghiêm trọng: không chấp nhận lỗi nào trên toàn bộ mẫu đã lấy
  return { letter, critical: { n: Math.max(major.n, minor.n), ac: 0, re: 1 }, major, minor }
}
export function judgeLot(lot, found) {
  const p = samplingPlan(lot)
  return ['critical', 'major', 'minor'].every((k) => (found[k] || 0) <= p[k].ac)
}
