import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      "/auth": "http://127.0.0.1:8000",
      "/documents": "http://127.0.0.1:8000",
      "/twin": "http://127.0.0.1:8000",
      "/faqs": "http://127.0.0.1:8000",
      "/users": "http://127.0.0.1:8000"
    },
  },
})