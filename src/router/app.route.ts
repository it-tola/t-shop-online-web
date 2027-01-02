import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth.store";
import { hasAnyRole } from "../utils/security";
import type { Role } from "../types/user";

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      component: () => import("../views/DefaultPageUser.vue"),
      meta: { hideLayout: true },
      children: [
        {
          path: "",
          name: "default",
          redirect: "/inventory",
        },
        {
          path: "inventory",
          name: "user-inventory",
          component: () => import("../views/UserInventory.vue"),
        },
        {
          path: "orders",
          name: "user-orders",
          component: () => import("../views/UserOrders.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "prices",
          name: "user-prices",
          component: () => import("../views/UserPrices.vue"),
        },
        {
          path: "ai",
          name: "ai",
          component: () => import("../views/AiChat.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "aba",
          name: "aba",
          component: () => import("../views/CheckoutView.vue"),
        },
        {
          path: "paywatchout/:orderId",
          name: "paywatchout",
          component: () => import("../composables/Paywaycheckout.vue"),
          props: true,
        },
        {
          path: "profile",
          name: "profile",
          component: () => import("../views/userProfilePage.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "account-security",
          name: "account-security",
          component: () => import("../views/Accountsecurityview.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "TopUpWallet",
          name: "TopUpWallet",
          component: () => import("../views/TopUpWallet.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "favourite",
          name: "favourite",
          component: () => import("../views/FavouriteUserPage.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "pay-with-qr",
          name: "pay-with-qr",
          component: () => import("../utils/ImagegenerateQrCode.vue"),
        },
        {
          path: "product-detail/:id",
          name: "product-detail",
          component: () => import("../views/Productdetail.vue"),
          meta: { isProductDetail: true },
        },
        {
          path: "add-to-cart",
          name: "add-to-cart",
          component: () => import("../views/Shoppingcart.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "search",
          name: "search",
          component: () => import("../views/productFilterResponse.vue"),
          meta: { requiresAuth: true },
        },
        {
          path: "about",
          name: "about",
          component: () => import("../views/AboutPage.vue"),
        },
        {
          path: "contact",
          name: "contact",
          component: () => import("../views/ContactPage.vue"),
        },
        {
          path: "profile-setting",
          name: "profile-setting",
          // @ts-ignore Vue SFC declaration is unavailable in this project configuration.
          component: () => import("../components/ProfileDetail.vue"),
          meta: { requiresAuth: true, hideFooter: true },
        },
        {
          path: "checkout",
          name: "checkout",
          redirect: { name: "add-to-cart", query: { checkout: "true" } },
        },
      ],
    },
    {
      path: "/register",
      name: "register",
      component: () => import("../composables/RegisterAdminPage.vue"),
      meta: { hideLayout: true, requiresGuest: true },
    },
    {
      path: "/seo-checker",
      name: "seo-checker",
      component: () => import("../views/SeoChecker.vue"),
      meta: { hideLayout: true },
    },
    {
      path: "/otp",
      name: "otp",
      alias: ["/verify-otp"],
      component: () => import("../composables/Otp.vue"),
      meta: { hideLayout: true, requiresGuest: true },
    },
    // ─── Staff / Administration Protected Routes ─────────────────────────────
    {
      path: "/dashboard",
      name: "dashboard",
      component: () => import("../components/DashboardAdminPage.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SUPERVISOR",
          "ROLE_MANAGER",
          "ROLE_DBA",
        ] as Role[],
      },
    },
    {
      path: "/scan-barcode",
      name: "scan-barcode",
      component: () => import("../components/BarCodeScanner.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SALE",
          "ROLE_MANAGER",
        ] as Role[],
      },
    },
    {
      path: "/product-images",
      name: "product-images",
      component: () => import("../components/ProductImageDetail.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/colours",
      name: "colours",
      component: () => import("../components/ColourAdminPage.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/products/import",
      name: "products-import",
      component: () => import("../components/ImportProduct.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/chart",
      name: "/chart",
      component: () => import("../utils/MainChart.vue"),
      meta: { lockViewport: true, requiresAuth: true, supportChat: true },
    },
    {
      path: "/suppliers",
      name: "suppliers",
      component: () => import("../components/SupplierControlPage.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/categories",
      name: "categories",
      component: () => import("../components/CategoryAdminPage.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/brands",
      name: "brands",
      component: () => import("../components/Brand.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/history-transaction",
      name: "historyTransaction",
      component: () => import("../components/HistoryTransaction.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SUPERVISOR",
          "ROLE_MANAGER",
        ] as Role[],
      },
    },
    {
      path: "/sales",
      name: "sales",
      component: () => import("../components/SaleProductAdmin.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SALE",
          "ROLE_SUPERVISOR",
          "ROLE_MANAGER",
        ] as Role[],
      },
    },
    {
      path: "/products/create",
      name: "product-create",
      component: () => import("../components/ProductAdminPage.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/reports",
      name: "reports",
      component: () => import("../components/ReportPage.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SUPERVISOR",
          "ROLE_MANAGER",
          "ROLE_AUDIT",
        ] as Role[],
      },
    },
    {
      path: "/order-history",
      name: "order-history",
      component: () => import("../components/OrderHistoryPanel.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SUPERVISOR",
          "ROLE_MANAGER",
          "ROLE_AUDIT",
          "ROLE_SALE",
        ] as Role[],
      },
    },
    {
      path: "/audit",
      name: "audit",
      component: () => import("../composables/AuditPage.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_AUDIT",
          "ROLE_DBA",
        ] as Role[],
      },
    },
    {
      path: "/delivery-setting",
      name: "delivery-setting",
      component: () => import("../components/SettingDelivery.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_MANAGER"] as Role[],
      },
    },
    {
      path: "/report-order-product",
      name: "report-order-product",
      component: () => import("../components/ReportOrderProducts.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SUPERVISOR",
          "ROLE_MANAGER",
          "ROLE_AUDIT",
        ] as Role[],
      },
    },
    {
      path: "/search-product",
      name: "search-product",
      component: () => import("../views/productFilterResponse.vue"),
      meta: { requiresAuth: true },
    },
    {
      path: "/control-user",
      name: "control-user",
      component: () => import("../components/User.vue"),
      meta: {
        requiresAuth: true,
        roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN", "ROLE_DBA"] as Role[],
      },
    },
    {
      path: "/admin/profile-setting",
      name: "admin-profile-setting",
      // @ts-ignore Vue SFC declaration is unavailable in this project configuration.
      component: () => import("../components/ProfileDetail.vue"),
      meta: {
        requiresAuth: true,
        roles: [
          "ROLE_SUPER_ADMIN",
          "ROLE_ADMIN",
          "ROLE_SUPERVISOR",
          "ROLE_MANAGER",
          "ROLE_AUDIT",
          "ROLE_DBA",
          "ROLE_SALE",
        ] as Role[],
      },
    },
    // ─── Utility & Error Routes
    {
      path: "/403",
      name: "403",
      component: () => import("../utils/Forbidden.vue"),
      meta: { hideLayout: true },
    },
    {
      path: "/:pathMatch(.*)*",
      name: "not-found",
      component: () => import("../utils/PageNotFound.vue"),
      meta: { hideLayout: true },
    },
    {
      path: "/verify/:invoice",
      name: "verify-receipt",
      component: () => import("../utils/VerifyReceipt.vue"),
      meta: { public: true }, // customers are not logged in
    },
  ],
});

/**
 * Global Navigation Guard:
 * - Ensures server session initialization completes before routing decisions.
 * - Enforces guest-only and auth-required routes.
 * - Enforces centralized RBAC permissions across all 8 supported roles.
 */
router.beforeEach(async (to) => {
  const auth = useAuthStore();

  // Public routes can render while profile restoration runs in the background.
  // Protected and guest-only routes wait for the shared one-time /auth/me call.
  const needsAuthState = Boolean(
    to.meta.requiresAuth ||
    to.meta.requiresGuest ||
    to.meta.roles ||
    to.meta.role,
  );
  if (needsAuthState && !auth.authReady) {
    await auth.initAuth();
  }

  if (to.meta.supportChat && auth.isAdmin && !auth.canUseSupportChat) {
    return auth.isLoggedIn
      ? { name: "dashboard" }
      : { name: "register", query: { redirect: to.fullPath } };
  }

  // 1. Check if route requires authentication
  if (to.meta.requiresAuth) {
    if (!auth.isLoggedIn) {
      return { name: "register", query: { redirect: to.fullPath } };
    }
  }

  // 2. Check if route is guest-only (e.g. login/register)
  if (to.meta.requiresGuest && auth.isLoggedIn) {
    return auth.isAdmin ? { name: "dashboard" } : { path: "/inventory" };
  }

  // 3. Centralized Role-Based Access Control (RBAC) Guard
  const requiredRoles =
    (to.meta.roles as Array<string | Role>) ||
    (to.meta.role ? [to.meta.role as string | Role] : null);

  if (requiredRoles && requiredRoles.length > 0) {
    if (!auth.isLoggedIn) {
      return { name: "register", query: { redirect: to.fullPath } };
    }

    const userRoleOrRoles = auth.roles.length > 0 ? auth.roles : auth.role;
    const hasAccess = hasAnyRole(userRoleOrRoles, requiredRoles, true);

    if (!hasAccess) {
      console.warn(
        `[Security Guard] Access denied to ${to.path} for role ${auth.role}`,
      );
      return { path: "/403" };
    }
  }
});

export default router;
