import { resolve, dirname, basename } from 'node:path'
import { defineConfig } from 'vite'

const designs = resolve('public/factorioio/blueprints')

export default defineConfig({
  root: 'public',
  publicDir: false,
  appType: 'mpa',
  server: {
    host: '127.0.0.1',
    port: 8765,
    fs: { allow: [resolve('public')] },
  },
  plugins: [{
    name: 'factorio-blueprints',
    async handleHotUpdate({ file, read, server }) {
      if (dirname(file) !== designs || !file.endsWith('.txt')) return
      server.ws.send('blueprint', { name: basename(file, '.txt'), text: await read() })
      return []
    },
  }],
})
