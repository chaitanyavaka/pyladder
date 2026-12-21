import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' makes the built site work at any GitHub Pages path
// (https://<user>.github.io/<repo>/) without changing this file.
export default defineConfig({
  plugins: [react()],
  base: './',
})
