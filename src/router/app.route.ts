import { createRouter, createWebHistory } from "vue-router"
import { useAuthStore } from "../stores/auth.store"

const router = createRouter( {
	history: createWebHistory(),
	routes: [
		{
			path: "/",
			redirect: "/dashboard",
		},
		{
			path: "/dashboard",
			name: "dashboard",
			component: () => import( "../components/DashboardAdminPage.vue" ),
		},
		{
			path: "/scan-barcode",
			name: "scan-barcode",
			component: () => import( "../components/BarCodeScanner.vue" ),
		},
		{
			path: "/products",
			name: "products",
			component: () => import( "../views/ProductsPage.vue" ),
		},
		{
			path: "/suppliers",
			name: "suppliers",
			component: () => import( "../components/SupplierControlPage.vue" ),
		},
		{
			path: "/categories",
			name: "categories",
			component: () => import( "../views/ViewPage.vue" ),
		},
		{
			path: "/brands",
			name: "brands",
			component: () => import( "../components/DashboardAdminPage.vue" ),
		},
		{
			path: "/pricing",
			name: "pricing",
			component: () => import( "../components/DashboardAdminPage.vue" ),
		},
		{
			path: "/reports",
			name: "reports",
			component: () => import( "../components/DashboardAdminPage.vue" ),
		},
	],
} )

router.beforeEach( async ( to, _from, next ) =>
{
	const auth = useAuthStore()

	if ( !auth.isLoggedIn )
	{
		await auth.initAuth()
	}

	if ( to.meta.requiresAuth && !auth.isLoggedIn )
	{
		next( "/login" )
		return
	}

	if ( to.meta.role && auth.role !== to.meta.role )
	{
		next( "/403" )
		return
	}

	next()
} )

export default router