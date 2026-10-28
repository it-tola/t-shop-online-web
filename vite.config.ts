
// import { defineConfig, createLogger } from 'vite'
// import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  define: {
    global: 'globalThis',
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