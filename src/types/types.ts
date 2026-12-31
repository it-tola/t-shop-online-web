import type { LucideIcon } from "lucide-vue-next";
export interface Conversation {
  id: string;
  name: string;
  avatar: string;
  lastMessage: string;
  createdAt: string;
  unread: boolean;
  icon?: "user" | "car";
}

export interface Message {
  id: string;
  sender: "me" | "them";
  text: string;
  timestamp: string;
  status?: "sent" | "read";
}

export interface Category {
  id: string;
  label: string;
  icon: LucideIcon;
}

export interface NavItem {
  icon?: any;
  label: string;
  route?: string;
  roles?: string[];
  children?: NavItem[];
}

export interface SkeletonColumn {
  type?: "text" | "image" | "badge" | "circle" | "actions" | "avatar-text";
  class?: string;
  count?: number;
}
