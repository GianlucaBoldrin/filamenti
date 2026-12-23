import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

// La pagina pubblicata può parlare solo con sé stessa e con l'API di GitHub:
// il token non può essere spedito altrove.
const csp: Plugin = {
  name: 'csp',
  apply: 'build',
  transformIndexHtml: () => [{
    tag: 'meta',
    injectTo: 'head-prepend',
    attrs: {
      'http-equiv': 'Content-Security-Policy',
      content: "default-src 'self'; connect-src 'self' https://api.github.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; object-src 'none'; base-uri 'none'; form-action 'none'",
    },
  }],
}

export default defineConfig({ base: './', plugins: [react(), csp] })
