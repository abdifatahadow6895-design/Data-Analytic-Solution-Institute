import type { LucideIcon } from 'lucide-react';
import type { UserRole } from '@/types';

export type NavItemStatus = 'ready' | 'soon';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** ready = demo or live for review; soon = scaffold only — labelled in the sidebar */
  status?: NavItemStatus;
  /** When set, only these roles see the item. Omit for all management roles. */
  roles?: UserRole[];
}

export interface NavSection {
  title: string;
  items: NavItem[];
}
