import { createRouter, createWebHistory } from "vue-router"
import { useAuthStore } from "../stores/auth.store"

const router = createRouter( {
	history: createWebHistory(),
	routes: [
		{
			path: "/",
			redirect: "/register",
		},
		{
			path: "/register",
			name: "register",
			component: () => import( "../composables/RegisterAdminPage.vue" ),
			meta: { hideLayout: true }
		},
		{
			path: "/otp",
			name: "otp",
			component: () => import( "../composables/Otp.vue" ),
			meta: { hideLayout: true }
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
			component: () => import( "../components/Brand.vue" ),
		},
		{
			path: "/pricing",
			name: "pricing",
			component: () => import( "../components/DashboardAdminPage.vue" ),
		},
		// {
		// 	path: "/reports",
		// 	name: "reports",
		// 	component: () => import( "../components/DashboardAdminPage.vue" ),
		// },
		{
			path: "/product",
			name: "product",
			component: () => import( "../components/ProductAdminPage.vue" )
		},
		{
			path: '/reports',
			name: 'reports',
			component: () => import( "../components/ReportPage.vue" )
		}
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