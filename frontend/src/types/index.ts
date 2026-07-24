// Mirrors the backend Prisma enums & models (kept in sync manually;
// could later be generated from the OpenAPI doc at /api/v1/docs-json).

export type UserRole =
  | 'SUPERADMIN'
  | 'ADMIN'
  | 'CASHIER'
  | 'WAITER'
  | 'KITCHEN';

export type TableStatus = 'FREE' | 'OCCUPIED' | 'BILL_REQUESTED' | 'DIRTY';

export type OrderStatus =
  | 'PENDING'
  | 'PREPARING'
  | 'READY'
  | 'SERVED'
  | 'PAID'
  | 'CANCELLED';

export type PaymentType = 'CASH' | 'CARD' | 'CLICK' | 'PAYME' | 'DEBT';

export type SubscriptionType = 'MONTHLY' | 'YEARLY' | 'LIFETIME';

export interface ApiEnvelope<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
  path: string;
  timestamp: string;
}

export interface AuthUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  restaurantId: string | null; // null for platform SUPERADMIN
}

export interface Restaurant {
  id: string;
  name: string;
  subdomain: string;
  isActive: boolean;
  subscriptionType: SubscriptionType;
  expiresAt: string | null;
  servicePercent: number;
  currency: string;
  createdAt: string;
}

export interface StaffUser {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  restaurantId: string | null;
  isDeleted: boolean;
  createdAt: string;
}

export interface CreateRestaurantInput {
  name: string;
  subdomain: string;
  subscriptionType?: SubscriptionType;
  expiresAt?: string;
  isActive?: boolean;
  servicePercent?: number;
  currency?: string;
}

export interface CreateUserInput {
  name: string;
  username: string;
  password: string;
  role: UserRole;
  restaurantId?: string;
}

export interface UpdateUserInput {
  name?: string;
  role?: UserRole;
  password?: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

export interface Table {
  id: string;
  restaurantId: string;
  tableNumber: string;
  hallName: string;
  status: TableStatus;
  currentOrderId: string | null;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  price: string; // Decimal serialised as string
  category: string;
  imageUrl: string | null;
  isAvailable: boolean;
  hasHalfPortion: boolean;
  halfPortionPrice: string | null;
}

export interface OrderItem {
  id: string;
  orderId: string;
  menuItemId: string;
  quantity: string;
  isHalf: boolean;
  priceAtOrder: string;
  itemStatus: string;
  note: string | null;
  menuItem?: { name: string };
}

export interface Order {
  id: string;
  restaurantId: string;
  tableId: string;
  waiterId: string | null;
  status: OrderStatus;
  totalAmount: string;
  discountPercent: number;
  servicePercent: number;
  finalAmount: string;
  paymentType: PaymentType | null;
  paidAt: string | null;
  createdAt: string;
  items?: OrderItem[];
  table?: Table;
  waiter?: { name: string } | null;
}

// ── DTOs (request payloads) ───────────────────────────────────

export interface OrderItemInput {
  menuItemId: string;
  quantity: number;
  isHalf?: boolean;
  note?: string;
}

export interface CreateOrderInput {
  tableId: string;
  items: OrderItemInput[];
  servicePercent?: number;
}

export interface PayOrderInput {
  paymentType: PaymentType;
  discountPercent?: number;
}

export interface CreateMenuItemInput {
  name: string;
  price: number;
  category: string;
  imageUrl?: string;
  hasHalfPortion?: boolean;
  halfPortionPrice?: number;
}

export interface CreateTableInput {
  tableNumber: string;
  hallName?: string;
}

export interface DayRevenue {
  date: string;
  revenue: number;
  orders: number;
}

export interface AuditLog {
  id: string;
  actionType: string;
  description: string;
  ipAddress: string | null;
  createdAt: string;
  user: { name: string; role: UserRole } | null;
}

export interface AdminSummary {
  todayRevenue: string;
  paidOrdersToday: number;
  ordersToday: number;
  activeOrders: number;
  tables: { total: number; free: number; occupied: number; billRequested: number };
  topItems: { name: string; quantity: number }[];
  revenue7d: DayRevenue[];
  paymentBreakdown: { type: string; count: number; sum: number }[];
  hourlyToday: { hour: number; revenue: number }[];
}

export interface PlatformSummary {
  totalRestaurants: number;
  activeRestaurants: number;
  expiringSoon: number;
  totalUsers: number;
  ordersToday: number;
  revenue7d: DayRevenue[];
  topRestaurants: { name: string; revenue: number }[];
  restaurants: {
    id: string;
    name: string;
    subdomain: string;
    isActive: boolean;
    expiresAt: string;
    _count: { users: number };
  }[];
}
