import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import basicSsl from '@vitejs/plugin-basic-ssl'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    ...(process.env.VITE_HTTPS === 'false' ? [] : [basicSsl()]),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Youhap คำนวณค่าเดินทาง',
        short_name: 'Youhap',
        description: 'คำนวณค่าเดินทางสำหรับเยี่ยมบ้านผู้ป่วย',
        theme_color: '#0ea5e9',
        background_color: '#ffffff',
        display: 'standalone',
        start_url: '/',
        icons: [],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
      },
    }),
  ],
  server: {
    host: true,
  },
})
