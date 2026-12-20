import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs'
import path from 'node:path'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const androidFcmConfigured = fs.existsSync(
    path.resolve(import.meta.dirname, 'android/app/google-services.json'),
  )

  const candidates = [
    env.VITE_API_PROXY_TARGET,
    env.VITE_API_BASE_URL,
    'https://skincarestoreapi.onrender.com',
  ]
  const rawTarget =
    candidates.find((val) => {
      if (!val || val.startsWith('/')) return false
      // Port 8080 is the local Spring Boot API used during development.
      return !/^https?:\/\/(localhost|127\.0\.0\.1):3000(\/|$)/i.test(val.trim())
    }) || 'https://skincarestoreapi.onrender.com'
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
      'import.meta.env.VITE_ANDROID_FCM_CONFIGURED': JSON.stringify(androidFcmConfigured),
    },

    server: {
      host: '0.0.0.0',
      port: 5173,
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

            proxy.on('error', (error, _req, res) => {
              console.error('[API Proxy Error]', error.message)
              if (res && 'headersSent' in res && !res.headersSent) {
                res.writeHead(502, { 'Content-Type': 'application/json' })
                res.end(JSON.stringify({ success: false, status: 502, message: 'Upstream API unavailable' }))
              }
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

    preview: {
      port: 4173,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: backendTarget.startsWith('https:'),
          cookieDomainRewrite: { '*': '' },
          cookiePathRewrite: { '*': '/' },
        },
      },
    },
  }
})

