import { createContext, useCallback, useContext, useEffect, useReducer } from 'react'
import { reducer } from './domain/reducer.js'
import { seedState } from './domain/seed.js'

const KEY = 'mes-camera-ai-v2'
const Ctx = createContext(null)

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY))
    if (s?.v === 1) return s
  } catch { /* dữ liệu hỏng hoặc trình duyệt chặn lưu trữ: dựng lại từ đầu */ }
  return seedState()
}

export function StoreProvider({ children }) {
  const [state, raw] = useReducer(reducer, null, load)
  const dispatch = useCallback((a) => raw({ at: Date.now(), ...a }), [])
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* vẫn chạy, chỉ không lưu */ }
  }, [state])
  useEffect(() => {
    if (!state.running) return
    const t = setInterval(() => dispatch({ type: 'tick', seed: Math.floor(Math.random() * 2 ** 31) }), 2000)
    return () => clearInterval(t)
  }, [state.running, dispatch])
  const reset = () => dispatch({ type: 'reset', state: seedState() })
  return <Ctx.Provider value={{ s: state, dispatch, reset }}>{children}</Ctx.Provider>
}
export const useStore = () => useContext(Ctx)
