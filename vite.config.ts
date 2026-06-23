import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'
import fs from 'fs'

// Serve lyra/*.jsx as raw static files — these are CDN-Babel scripts, not ES modules
const lyraStaticPlugin = {
  name: 'lyra-static',
  configureServer(server: any) {
    server.middlewares.use((req: any, res: any, next: any) => {
      if (req.url?.startsWith('/lyra/') && req.url.endsWith('.jsx')) {
        const filePath = path.resolve(__dirname, req.url.slice(1))
        if (fs.existsSync(filePath)) {
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8')
          fs.createReadStream(filePath).pipe(res)
          return
        }
      }
      next()
    })
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), lyraStaticPlugin],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: process.env.PORT ? parseInt(process.env.PORT) : 5173,
    strictPort: true,
  },
})
