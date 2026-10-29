
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  // Extract the target origin from VITE_API_BASE_URL or VITE_BACKEND_TARGET
  // e.g. "http://localhost:8080/api/v1" -> "http://localhost:8080"
  // e.g. "https://skincarestoreapi.onrender.com/api/v1" -> "https://skincarestoreapi.onrender.com"
  const rawUrl = env.VITE_API_BASE_URL || env.VITE_BACKEND_TARGET || 'https://skincarestoreapi.onrender.com'
  let backendTarget = 'https://skincarestoreapi.onrender.com'

  if (rawUrl.startsWith('http://') || rawUrl.startsWith('https://')) {
    try {
      const parsed = new URL(rawUrl)
      backendTarget = parsed.origin
    } catch {
      backendTarget = rawUrl.replace(/\/api\/v1\/?$/, '')
    }
  }

  console.log(`\n  ➜  [BFF Proxy] Forwarding /api to backend: ${backendTarget}\n`)

  return {
    plugins: [vue(), tailwindcss()],
    define: {
      global: 'globalThis',
    },
    server: {
      host: true,
      port: 5173,
      proxy: {
        '/api': {
          target: backendTarget,
          changeOrigin: true,
          secure: backendTarget.startsWith('https:'),
          ws: true,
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
                proxyRes.headers['set-cookie'] = setCookie.map((cookie: string) => {
                  // Ensure cookies sent to http://localhost:5173 are accepted by all browsers
                  return cookie
                    .replace(/;\s*Secure/gi, '')
                    .replace(/;\s*SameSite=None/gi, '; SameSite=Lax')
                })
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
              if (id.includes('@ionic') || id.includes('ionicons')) {
                return 'vendor-ionic'
              }
              if (id.includes('chart.js') || id.includes('vue-chartjs')) {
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

// const logger = createLogger()

// const originalInfo = logger.info

// logger.info = ( msg, options ) =>
// {
//   if ( msg.includes( 'Local:' ) )
//   {
//     originalInfo( '  ➜  Local:   http://localhost:5173/', options )
//     return
//   }

//   if ( msg.includes( 'Network:' ) )
//   {
//     return
//   }

//   originalInfo( msg, options )
// }

// export default defineConfig( {
//   customLogger: logger,

//   plugins: [
//     vue(),
//     tailwindcss(),
//   ],

//   server: {
//     host: true,
//     port: 5173,
//     allowedHosts: [ 'localhost' ],
//     proxy: {                       
//       '/api': {
//         target: 'http://localhost:8080',  
//         changeOrigin: true,
//       },
//     },
//   },
//   define: {
//     global: 'globalThis'
//   },
// } )