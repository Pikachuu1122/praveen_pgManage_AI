import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The dev server proxies API and realtime traffic to the backend
const BACKEND = process.env.VITE_BACKEND_URL || 'http://localhost:5000'
const IS_OFFLINE = process.env.VITE_OFFLINE_MODE === 'true'

export default defineConfig({
  plugins: [
    react(),
  ],
  server: {
    port: 5173,
    host: true,
    strictPort: true,
    proxy: IS_OFFLINE ? undefined : {
      '/api': { target: BACKEND, changeOrigin: true },
      '/socket.io': { target: BACKEND, ws: true, changeOrigin: true }
    },
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization'
    }
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          ui: ['lucide-react'],
          sqlite: ['@capacitor-community/sqlite'],
        }
      }
    },
    // Ensure proper asset paths for Capacitor
    assetsInlineLimit: 0,
  },
  resolve: {
    alias: {
      '@': '/src',
      '@components': '/src/components',
      '@pages': '/src/pages',
      '@assets': '/src/assets',
      '@hooks': '/src/hooks',
      '@utils': '/src/utils',
      '@context': '/src/context',
      '@routes': '/src/routes',
    }
  },
  define: {
    'process.env.VITE_OFFLINE_MODE': JSON.stringify(IS_OFFLINE),
    'process.env.VITE_NATIVE_MODE': JSON.stringify(true),
  },
  // For Capacitor, ensure base is relative
  base: './',
})