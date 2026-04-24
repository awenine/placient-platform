import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000', // Your backend server
        changeOrigin: true,
        // The rewrite rule should pass the full path to the backend, 
        // as the backend itself is already prefixed with /api/v1.
        // We only want to ensure /api routes hit the backend, not rewrite them.
        // Removing the rewrite will make the proxy forward /api/v1/auth/token as /api/v1/auth/token
        // which matches the backend's router prefix logic.
      },
    },
  },
})
