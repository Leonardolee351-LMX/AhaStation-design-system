import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 9002,
    strictPort: true,
    host: true,
  },
  preview: {
    port: 9002,
    strictPort: true,
    host: true,
  },
})
