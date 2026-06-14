/// <reference types="vite/client" />

// ─── .vue file support ─────────────────────────────────────────────
declare module "*.vue" {
  import type { DefineComponent } from "vue"
  const component: DefineComponent<{}, {}, any>
  export default component
}

// ─── Vue Router meta typing extension ──────────────────────────────
import "vue-router"

declare module 'vue-router' {
  interface RouteMeta
  {
    requiresAuth?: boolean
    requiresGuest?: boolean
    hideLayout?: boolean
    role?: string
  }
}

declare module "*.vue" {
  import type { DefineComponent } from "vue"
  const component: DefineComponent<{}, {}, any>
  export default component
}
// IMPORTANT: ensures this file is treated as a module
export { }