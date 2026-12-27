import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' + HashRouter: bản build chạy được ở mọi đường dẫn tĩnh, không cần cấu hình rewrite
export default defineConfig({ base: './', plugins: [react()], build: { chunkSizeWarningLimit: 900 } })
