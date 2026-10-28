import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'
import { hasAnyRole, isTokenExpired } from '../utils/security'
import type { AppRole } from '../types/user'

const router = createRouter({
	history: createWebHistory(),
	routes: [
		{
			path: '/',
			component: () => import('../views/DefaultPageUser.vue'),
			meta: { hideLayout: true },
			children: [
				{
					path: '',
					name: 'default',
					redirect: '/inventory'
				},
				{
					path: 'inventory',
					name: 'user-inventory',
					component: () => import('../views/UserInventory.vue'),
				},
				{
					path: 'orders',
					name: 'user-orders',
					component: () => import('../views/UserOrders.vue'),
					meta: { requiresAuth: true },
				},
				{
					path: 'prices',
					name: 'user-prices',
					component: () => import('../views/UserPrices.vue'),
				},
				{
					path: 'ai',
					name: 'ai',
					component: () => import('../views/AiChat.vue'),
				},
				{
					path: 'aba',
					name: 'aba',
					component: () => import('../views/CheckoutView.vue'),
				},
				{
					path: 'paywatchout/:orderId',
					name: 'paywatchout',
					component: () => import('../composables/Paywaycheckout.vue'),
					props: true,
				},
				{
					path: 'profile',
					name: 'profile',
					component: () => import('../views/userProfilePage.vue'),
					meta: { requiresAuth: true },
				},
				{
					path: 'account-security',
					name: 'account-security',
					component: () => import('../views/Accountsecurityview.vue'),
					meta: { requiresAuth: true },
				},
				{
					path: 'TopUpWallet',
					name: 'TopUpWallet',
					component: () => import('../views/TopUpWallet.vue'),
					meta: { requiresAuth: true },
				},
				{
					path: 'favourite',
					name: 'favourite',
					component: () => import('../views/FavouriteUserPage.vue'),
					meta: { requiresAuth: true },
				},
				{
					path: 'pay-with-qr',
					name: 'pay-with-qr',
					component: () => import('../utils/ImagegenerateQrCode.vue'),
				},
				{
					path: 'chart',
					name: 'chart',
					component: () => import('../utils/MainChart.vue'),
					meta: { lockViewport: true }
				},
				{
					path: 'product-detail/:id',
					name: 'product-detail',
					component: () => import('../views/Productdetail.vue'),
					meta: { isProductDetail: true }
				},
				{
					path: 'add-to-cart',
					name: 'add-to-cart',
					component: () => import('../views/Shoppingcart.vue'),
					meta: { requiresAuth: true }
				},
				{
					path: 'search',
					name: 'search',
					component: () => import('../views/productFilterResponse.vue'),
					meta: { requiresAuth: true }
				},
				{
					path: 'checkout',
					name: 'checkout',
					redirect: { name: 'add-to-cart', query: { checkout: 'true' } },
				},
			],
		},
		{
			path: '/register',
			name: 'register',
			component: () => import('../composables/RegisterAdminPage.vue'),
			meta: { hideLayout: true, requiresGuest: true },
		},
		{
			path: '/otp',
			name: 'otp',
			component: () => import('../composables/Otp.vue'),
			meta: { hideLayout: true, requiresGuest: true },
		},
		// ─── Staff / Administration Protected Routes ─────────────────────────────
		{
			path: '/dashboard',
			name: 'dashboard',
			component: () => import('../components/DashboardAdminPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'DBA'] as AppRole[] },
		},
		{
			path: '/scan-barcode',
			name: 'scan-barcode',
			component: () => import('../components/BarCodeScanner.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'SALE', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/product-images',
			name: 'product-images',
			component: () => import('../components/ProductImageDetail.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/colours',
			name: 'colours',
			component: () => import('../components/ColourAdminPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/products/import',
			name: 'products-import',
			component: () => import('../components/ImportProduct.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/chart',
			name: '/chart',
			component: () => import('../utils/MainChart.vue'),
			meta: { lockViewport: true }
		},
		{
			path: '/suppliers',
			name: 'suppliers',
			component: () => import('../components/SupplierControlPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/categories',
			name: 'categories',
			component: () => import('../components/CategoryAdminPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/brands',
			name: 'brands',
			component: () => import('../components/Brand.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/pricing',
			name: 'pricing',
			component: () => import('../components/DashboardAdminPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/sales',
			name: 'sales',
			component: () => import('../components/SaleProductAdmin.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'SALE', 'SUPERVISOR', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/products/create',
			name: 'product-create',
			component: () => import('../components/ProductAdminPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/reports',
			name: 'reports',
			component: () => import('../components/ReportPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'AUDIT'] as AppRole[] },
		},
		{
			path: '/order-history',
			name: 'order-history',
			component: () => import('../components/OrderHistoryPanel.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'AUDIT', 'SALE'] as AppRole[] },
		},
		{
			path: '/audit',
			name: 'audit',
			component: () => import('../composables/AuditPage.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'AUDIT', 'DBA'] as AppRole[] },
		},
		{
			path: '/delivery-setting',
			name: 'delivery-setting',
			component: () => import('../components/SettingDelivery.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'MANAGER'] as AppRole[] },
		},
		{
			path: '/report-order-prodcut',
			name: 'report-order-prodcut',
			component: () => import('../components/ReportOrderProducts.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'SUPERVISOR', 'MANAGER', 'AUDIT'] as AppRole[] },
		},
		{
			path: '/search-product',
			name: 'search-product',
			component: () => import('../views/productFilterResponse.vue'),
			meta: { requiresAuth: true }
		},
		{
			path: '/control-user',
			name: 'control-user',
			component: () => import('../components/User.vue'),
			meta: { requiresAuth: true, roles: ['ADMIN', 'DBA'] as AppRole[] },
		},
		// ─── Utility & Error Routes ──────────────────────────────────────────────
		{
			path: '/403',
			name: '403',
			component: () => import('../utils/Forbidden.vue'),
			meta: { hideLayout: true },
		},
		{
			path: '/:pathMatch(.*)*',
			name: 'not-found',
			component: () => import('../utils/PageNotFound.vue'),
			meta: { hideLayout: true },
		},
	],
})

/**
 * Global Navigation Guard:
 * - Ensures auth session initialization.
 * - Enforces guest-only and auth-required routes.
 * - Enforces RBAC permissions across all 7 supported roles.
 */
router.beforeEach((to) => {
	const auth = useAuthStore()

	// Ensure auth is initialized from storage
	if (!auth.authReady) {
		auth.initAuth()
	}

	// 1. Check if route requires authentication
	if (to.meta.requiresAuth) {
		if (!auth.isLoggedIn) {
			return { name: 'register', query: { redirect: to.fullPath } }
		}

		// Check if token is expired and no refresh token exists
		if (isTokenExpired(auth.token, 0) && (!auth.refreshToken || isTokenExpired(auth.refreshToken, 0))) {
			auth.logout()
			return { name: 'register', query: { redirect: to.fullPath } }
		}
	}

	// 2. Check if route is guest-only (e.g. login/register)
	if (to.meta.requiresGuest && auth.isLoggedIn) {
		return auth.isAdmin ? { name: 'dashboard' } : { path: '/inventory' }
	}

	// 3. Centralized Role-Based Access Control (RBAC) Guard
	const requiredRoles = (to.meta.roles as string[]) || (to.meta.role ? [to.meta.role as string] : null)

	if (requiredRoles && requiredRoles.length > 0) {
		if (!auth.isLoggedIn) {
			return { name: 'register', query: { redirect: to.fullPath } }
		}

		const hasAccess = hasAnyRole(auth.role, requiredRoles, true)
		if (!hasAccess) {
			console.warn(`[Security Guard] Access denied to ${to.path} for role ${auth.role}`)
			return { path: '/403' }
		}
	}
})

export default router
