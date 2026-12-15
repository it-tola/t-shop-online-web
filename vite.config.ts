import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  const rawTarget =
    env.VITE_API_PROXY_TARGET || env.VITE_API_BASE_URL || 'http://localhost:8080'
  const backendTarget = rawTarget
    .replace(/\/api(\/v\d+)?\/?$/, '')
    .replace(/\/+$/, '')

  return {
    plugins: [
      vue(),
      tailwindcss(),
    ],

    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, './src'),
      },
    },

    define: {
      global: 'globalThis',
    },

    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true,

      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: backendTarget.startsWith('https:'),

          cookieDomainRewrite: {
            '*': '',
          },

          cookiePathRewrite: {
            '*': '/',
          },

          configure: (proxy) => {
            proxy.on('proxyRes', (proxyRes) => {
              const setCookie = proxyRes.headers['set-cookie']

              if (setCookie && Array.isArray(setCookie)) {
                proxyRes.headers['set-cookie'] =
                  setCookie.map((cookie: string) => {
                    return cookie
                      .replace(/;\s*Secure/gi, '')
                      .replace(
                        /;\s*SameSite=None/gi,
                        '; SameSite=Lax',
                      )
                  })
              }
            })

            proxy.on('error', (error, _req, _res) => {
              console.error('[API Proxy Error]', error.message)
            })
          },
        },
      },
    },

    build: {
      chunkSizeWarningLimit: 1200,

      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (
                id.includes('@ionic') ||
                id.includes('ionicons')
              ) {
                return 'vendor-ionic'
              }

              if (
                id.includes('chart.js') ||
                id.includes('vue-chartjs')
              ) {
                return 'vendor-charts'
              }

              if (id.includes('sweetalert2')) {
                return 'vendor-swal'
              }
            }
          },
        },
      },
    },
  }
})

