import type { Component } from "vue";

export type UserStatus = "online" | "offline" | "busy";
export interface UserProfile {
  name: string;
  username: string;
  avatar: string;
  status: UserStatus;
}

export interface MenuItemBadge {
  text: string;
  className: string;
}

export interface MenuItem {
  icon: Component;
  label: string;
  action: string;
  iconClass?: string;
  badge?: MenuItemBadge;
  rightIcon?: string;
  showAvatar?: boolean;
}

export interface StatusItem {
  value: string;
  icon: Component;
  label: string;
}

export interface ProfileMenuItem {
  label: string;
  subtitle: string;
  icon: Component;
  iconBg: string;
  route: string;
}
