import type { Component } from "vue";
import type { CategoryResponse } from "./category";

export interface NavChild {
  label: string;
  route: string;
  roles?: string[];
}

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: Component;
  route?: string;
  roles?: string[];
  badge?: number | string;
  shortcut?: string;
  children?: NavChild[];
}

export interface NavGroup {
  heading?: string;
  items: SidebarNavItem[];
}

export interface AdminHeaderProps {
  searchQuery: string;
  isSidebarOpen: boolean;
  isDesktopCollapsed: boolean;
}

export interface DashboardSidebarProps {
  navGroups: NavGroup[];
  workspaceName?: string;
  workspacePlan?: string;
  userName?: string;
  userAvatar?: string | null;
  isOpen?: boolean;
}

export interface MiniLocationMapProps {
  modelValue?: string;
  defaultLat?: number;
  defaultLng?: number;
}

export interface PageLayoutProps {
  /** Extra classes for the outer flex container */
  containerClass?: string;
  /** Extra classes for the <main> content container */
  mainClass?: string;
  /** Mobile: lock viewport height with scrollable <main> and pinned footer; Desktop: normal page scroll */
  stickyFooterMobile?: boolean;
  /** Render <RouterView /> automatically when no default slot is provided */
  useRouterView?: boolean;
}

export interface SearchModalProps {
  modelValue: string;
  placeholder?: string;
  ariaLabel?: string;
}

export interface TurnstileWidgetProps {
  siteKey?: string;
  action?: string;
  cData?: string;
  theme?: "auto" | "light" | "dark";
  size?: "normal" | "flexible" | "compact";
  tabindex?: number;
}

export interface UserDropDownProps {
  collapsed?: boolean;
  placement?: "bottom-end" | "top-start" | "top-end";
  isSidebarBottom?: boolean;
}

export interface DeskTopCategoryBarProps {
  categories?: CategoryResponse[];
  selectedId?: string;
}

export interface HeroSlide {
  id: string;
  eyebrow: string;
  titleLine1: string;
  titleLine2: string;
  subtitle: string;
  badgeTop: string;
  badgeBottom: string;
  image: string;
  imageAlt: string;
  matchKeyword: string;
}

export interface QrCodeModalProps {
  label?: string;
  amount?: number;
  currencySymbol?: string;
  qrString?: string;
  qrImage?: string;
  transactionId?: string;
  deeplink?: string;
  paymentMethod?: string;
  orderId?: string;
  md5?: string;
  bakongAccount?: string;
  isPreviewFallback?: boolean;
  canRegenerate?: boolean;
}

export interface TopUpSuccessModalProps {
  addedAmount: number;
  newBalance: number;
  transactionId: string;
  dateTime: string;
  paymentMethod?: string;
}

export interface SkeletonGridConfig {
  numCards: number;
  cols: number;
  xBase: number;
  yBase: number;
  xStep: number;
  yStep: number;
}

export interface UserHeaderActionsProps {
  cartCount: number;
}
