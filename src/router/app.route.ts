
import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'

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
					meta: { lockViewport: true } // 👈 Locks the view only for the Chat Component
				},
				{
					path: 'product-detail/:id',
					name: 'product-detail',
					component: () => import('../views/Productdetail.vue'),
					meta: { isProductDetail: true } // 👈 Signals natural overflow logic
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
					component: () => import('../views/Checkoutpage.vue'),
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
		{
			path: '/dashboard',
			name: 'dashboard',
			component: () => import('../components/DashboardAdminPage.vue'),
			meta: { requiresAuth: true, role: 'ROLE_ADMIN' },
		},
		{
			path: '/scan-barcode',
			name: 'scan-barcode',
			component: () => import('../components/BarCodeScanner.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/product-images',
			name: 'product-images',
			component: () => import('../components/ProductImageDetail.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/colours',
			name: 'colours',
			component: () => import('../components/ColourAdminPage.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/products/import',
			name: 'products-import',
			component: () => import('../components/ImportProduct.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/chart',
			name: '/chart',
			component: () => import('../utils/MainChart.vue'),
			meta: { lockViewport: true } // 👈 Locks the view only for the Chat Component
		},
		{
			path: '/suppliers',
			name: 'suppliers',
			component: () => import('../components/SupplierControlPage.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/categories',
			name: 'categories',
			component: () => import('../components/CategoryAdminPage.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/brands',
			name: 'brands',
			component: () => import('../components/Brand.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/pricing',
			name: 'pricing',
			component: () => import('../components/DashboardAdminPage.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/sales',
			name: 'sales',
			component: () => import('../components/SaleProductAdmin.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/products/create',
			name: 'product-create',
			component: () => import('../components/ProductAdminPage.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/reports',
			name: 'reports',
			component: () => import('../components/ReportPage.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/order-history',
			name: 'order-history',
			component: () => import('../components/OrderHistoryPanel.vue'),
			meta: { requiresAuth: true },
		},
		{
			path: '/audit',
			name: 'audit',
			component: () => import('../composables/AuditPage.vue'),
			meta: { requiresAuth: true, role: 'ROLE_ADMIN' },
		},
		{
			path: '/delivery-setting',
			name: 'delivery-setting',
			component: () => import('../components/SettingDelivery.vue'),
			meta: { requiresAuth: true, role: 'ROLE_ADMIN' },
		},
		{
			path: '/report-order-prodcut',
			name: 'report-order-prodcut',
			component: () => import('../components/ReportOrderProducts.vue'),
			meta: { requiresAuth: true, role: 'ROLE_ADMIN' },
		},
		{
			path: '/search-product',
			name: 'search-product',
			component: () => import('../views/productFilterResponse.vue'),
			meta: { requiresAuth: true }
		},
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
		{
			path: '/control-user',
			name: 'control-user',
			component: () => import('../components/User.vue'),
			meta: { requiresAuth: true, role: 'ROLE_ADMIN' },
		},
	],
})

router.beforeEach((to) => {
	const auth = useAuthStore()

	// Make sure auth is initialized (reads from localStorage/sessionStorage)
	if (!auth.authReady) {
		auth.initAuth()
	}

	if (to.meta.requiresAuth && !auth.isLoggedIn) {
		return { name: 'register' }
	}

	if (to.meta.requiresGuest && auth.isLoggedIn) {
		return auth.isAdmin ? { name: 'dashboard' } : { path: '/inventory' }
	}

	// Role check: only block if the route requires a specific role
	if (to.meta.role && auth.isLoggedIn && auth.role !== to.meta.role) {
		return { path: '/403' }
	}
})

export default router