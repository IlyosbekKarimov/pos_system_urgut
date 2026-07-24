import type { UserRole } from '@/types';

export interface NavItem {
  href: string;
  label: string;
  icon: string;
  roles: UserRole[];
  exact?: boolean;
}

/**
 * Role-aware navigation — each role gets a purpose-built set, not one template:
 *  - SUPERADMIN: platform overview + tenants
 *  - ADMIN: analytics dashboard + full management
 *  - CASHIER: fast "Kassa" (sales) + history
 *  - WAITER: floor only (take orders)
 *  - KITCHEN: KDS only
 */
export const NAV_ITEMS: NavItem[] = [
  { href: '/superadmin', label: 'Dashboard', icon: '📊', roles: ['SUPERADMIN'], exact: true },
  { href: '/superadmin/restaurants', label: 'Restoranlar', icon: '🏢', roles: ['SUPERADMIN'] },

  { href: '/admin', label: 'Dashboard', icon: '📊', roles: ['ADMIN'], exact: true },
  { href: '/tables', label: 'Stollar', icon: '🍽️', roles: ['ADMIN', 'WAITER'] },
  { href: '/kassa', label: 'Kassa', icon: '💵', roles: ['CASHIER', 'ADMIN'] },
  { href: '/kitchen', label: 'Oshxona', icon: '🍳', roles: ['KITCHEN', 'ADMIN'] },
  { href: '/orders', label: 'Buyurtmalar', icon: '🧾', roles: ['ADMIN', 'CASHIER'] },

  { href: '/admin/menu', label: 'Menyu', icon: '📋', roles: ['ADMIN'] },
  { href: '/admin/tables', label: 'Stollar sozlash', icon: '⚙️', roles: ['ADMIN'] },
  { href: '/admin/staff', label: 'Xodimlar', icon: '👥', roles: ['ADMIN'] },
  { href: '/admin/audit', label: 'Audit', icon: '🛡️', roles: ['ADMIN'] },
  { href: '/admin/settings', label: 'Sozlamalar', icon: '🔧', roles: ['ADMIN'] },
];

export function navForRole(role: UserRole): NavItem[] {
  return NAV_ITEMS.filter((i) => i.roles.includes(role));
}

export function isActive(item: NavItem, pathname: string): boolean {
  return item.exact
    ? pathname === item.href
    : pathname === item.href || pathname.startsWith(item.href + '/');
}

/** Purpose-built landing per role. */
export function landingFor(role: UserRole): string {
  switch (role) {
    case 'SUPERADMIN':
      return '/superadmin';
    case 'ADMIN':
      return '/admin';
    case 'CASHIER':
      return '/kassa';
    case 'KITCHEN':
      return '/kitchen';
    default:
      return '/tables';
  }
}
