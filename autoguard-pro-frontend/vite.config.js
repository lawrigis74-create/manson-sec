// vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'  // ← remove this line if NOT a React project
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),          // ← remove if not React
    tailwindcss(),
  ],
})