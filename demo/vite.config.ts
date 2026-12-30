import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  // CodeSandbox serves previews from *.csb.app, which Vite blocks by default.
  server: { allowedHosts: ['.csb.app'] }
})
