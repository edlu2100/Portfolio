import { defineConfig, loadEnv } from 'vite'
import { createDeskSms } from './api/desk-sms.mjs'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const sms = createDeskSms(loadEnv(mode, process.cwd(), 'DESK_TWILIO_'))
  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'desk-sms',
        configureServer(server) { server.middlewares.use('/api/desk-sms', sms) },
        configurePreviewServer(server) { server.middlewares.use('/api/desk-sms', sms) },
      },
    ],
    build: {
      rollupOptions: {
        input: ['index.html', 'berget/index.html'],
        output: {
          manualChunks: {
            'vendor-react': ['react', 'react-dom'],
          },
        },
      },
    },
  }
})
