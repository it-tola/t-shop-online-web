import { computed } from "vue";
import { useI18n } from "vue-i18n";
import {
  ChartColumnIncreasing,
  Logs,
  Tag,
  LayoutGrid,
  Package,
  DollarSign,
  TrendingUp,
  User,
  Users,
  ScanBarcode,
  BadgePercent,
  MessageSquare,
} from "lucide-vue-next";
import type { NavItem } from "../types/types";
import type { NavGroup } from "../types/props";
import { useAuthStore } from "../stores/auth.store";
import { hasAnyRole } from "../utils/security";

export function useAdminNavigation() {
  const authSession = useAuthStore();
  const { t } = useI18n();

  const navItems = computed<NavItem[]>(() => [
    {
      icon: ChartColumnIncreasing,
      label: t("admin.nav.dashboard"),
      route: "/dashboard",
      roles: ["ROLE_ADMIN", "ROLE_SUPERVISOR", "ROLE_MANAGER", "ROLE_DBA"],
    },
    {
      icon: Users,
      label: t("admin.nav.userControl"),
      route: "/control-user",
      roles: ["ROLE_ADMIN", "ROLE_DBA"],
    },
    {
      icon: User,
      label: t("admin.nav.suppliers"),
      route: "/suppliers",
      roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
    },
    {
      icon: Tag,
      label: t("admin.nav.brands"),
      route: "/brands",
      roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
    },
    {
      icon: Package,
      label: t("admin.nav.products"),
      roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
      children: [
        {
          label: t("admin.nav.categories"),
          route: "/categories",
          roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
        },
        {
          label: t("admin.nav.colours"),
          route: "/colours",
          roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
        },
        {
          label: t("admin.nav.createProduct"),
          route: "/products/create",
          roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
        },
        {
          label: t("admin.nav.importProduct"),
          route: "/products/import",
          roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
        },
        {
          label: t("admin.nav.productImages"),
          route: "/product-images",
          roles: ["ROLE_ADMIN", "ROLE_MANAGER"],
        },
      ],
    },
    {
      icon: ScanBarcode,
      label: t("admin.nav.scanBarcode"),
      route: "/scan-barcode",
      roles: ["ROLE_ADMIN", "ROLE_SALE", "ROLE_MANAGER"],
    },
    {
      icon: BadgePercent,
      label: t("admin.nav.quickSales"),
      route: "/sales",
      roles: ["ROLE_ADMIN", "ROLE_SALE", "ROLE_SUPERVISOR", "ROLE_MANAGER"],
    },
    {
      icon: LayoutGrid,
      label: t("admin.nav.customerOrders"),
      route: "/report-order-product",
      roles: ["ROLE_ADMIN", "ROLE_SUPERVISOR", "ROLE_MANAGER", "ROLE_AUDIT"],
    },
    {
      icon: MessageSquare,
      label: t("admin.nav.liveChat"),
      route: "/chart",
      roles: ["ROLE_SUPER_ADMIN", "ROLE_ADMIN"],
    },
    {
      icon: DollarSign,
      label: t("admin.nav.historyTransaction"),
      route: "/history-transaction",
      roles: [
        "ROLE_SUPER_ADMIN",
        "ROLE_ADMIN",
        "ROLE_SUPERVISOR",
        "ROLE_MANAGER",
      ],
    },
    {
      icon: TrendingUp,
      label: t("admin.nav.reports"),
      route: "/reports",
      roles: ["ROLE_ADMIN", "ROLE_SUPERVISOR", "ROLE_MANAGER", "ROLE_AUDIT"],
    },
    {
      icon: Logs,
      label: t("admin.nav.audit"),
      route: "/audit",
      roles: ["ROLE_ADMIN", "ROLE_AUDIT", "ROLE_DBA"],
    },
  ]);

  function canView(item: { roles?: string[] }) {
    if (!item.roles?.length) return true;
    return hasAnyRole(authSession.roles, item.roles, true);
  }

  const filteredNavItems = computed(() =>
    navItems.value
      .filter(canView)
      .filter(
        (item) => item.route !== "/chart" || authSession.canUseSupportChat,
      )
      .map((item) => {
        if (!item.children) return item;
        return {
          ...item,
          children: item.children.filter(canView),
        };
      })
      .filter((item) => !item.children || item.children.length > 0),
  );

  const sidebarNavGroups = computed<NavGroup[]>(() => {
    const all = filteredNavItems.value;
    const isReportOrAudit = (item: NavItem) =>
      ["reports", "audit"].includes(item.route?.replace("/", "") ?? "");

    const main = all.filter((item) => !isReportOrAudit(item));
    const dev = all.filter(isReportOrAudit);

    const toNavItem = (item: NavItem) => ({
      id: item.route ?? item.label,
      label: item.label,
      icon: item.icon,
      route: item.route,
      roles: item.roles,
      children: item.children?.map((c) => ({
        label: c.label,
        route: c.route ?? "/",
        roles: c.roles,
      })),
    });

    const groups: NavGroup[] = [
      { items: main.slice(0, 3).map(toNavItem) },
      {
        heading: t("admin.nav.products") || "Management",
        items: main.slice(3).map(toNavItem),
      },
    ];
    if (dev.length) {
      groups.push({ heading: "Reports & Audit", items: dev.map(toNavItem) });
    }
    return groups;
  });

  return { sidebarNavGroups };
}
