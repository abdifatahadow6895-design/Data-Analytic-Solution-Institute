import type { LucideIcon } from 'lucide-react';

export type NavItemStatus = 'ready' | 'soon';

export interface NavItem {
  label: string;
  path: string;
  icon: LucideIcon;
  /** ready = demo or live for review; soon = scaffold only — labelled in the sidebar */
  status?: NavItemStatus;
}

export interface NavSection {
  title: string;
  items: NavItem[];
}
