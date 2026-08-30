// import { defineConfig, createLogger } from 'vite'
// import vue from '@vitejs/plugin-vue'
// import tailwindcss from '@tailwindcss/vite'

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
//   },
//   define: {
//     global: 'globalThis'
//   },
// } )

import { defineConfig, createLogger } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

const logger = createLogger()

const originalInfo = logger.info

logger.info = ( msg, options ) =>
{
  if ( msg.includes( 'Local:' ) )
  {
    originalInfo( '  ➜  Local:   http://localhost:5173/', options )
    return
  }

  if ( msg.includes( 'Network:' ) )
  {
    return
  }

  originalInfo( msg, options )
}

export default defineConfig( {
  customLogger: logger,

  plugins: [
    vue(),
    tailwindcss(),
  ],

  server: {
    host: true,
    port: 5173,
    allowedHosts: [ 'localhost' ],
    proxy: {                       
      '/api': {
        target: 'http://localhost:8080',  
        changeOrigin: true,
      },
    },
  },
  define: {
    global: 'globalThis'
  },
} )