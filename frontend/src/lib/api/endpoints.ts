import { api } from './client';
import type {
  AdminSummary,
  AuditLog,
  CreateMenuItemInput,
  CreateOrderInput,
  CreateRestaurantInput,
  CreateTableInput,
  CreateUserInput,
  UpdateUserInput,
  LoginResponse,
  MenuItem,
  Order,
  OrderStatus,
  PayOrderInput,
  PlatformSummary,
  Restaurant,
  StaffUser,
  Table,
} from '@/types';

export const reportsApi = {
  summary: () => api.get<AdminSummary>('/reports/summary').then((r) => r.data),
  platform: () =>
    api.get<PlatformSummary>('/reports/platform').then((r) => r.data),
};

export const auditApi = {
  list: (actionType?: string) =>
    api
      .get<{ items: AuditLog[]; total: number }>('/audit-logs', {
        params: actionType ? { actionType } : undefined,
      })
      .then((r) => r.data),
  types: () => api.get<string[]>('/audit-logs/types').then((r) => r.data),
};

export const authApi = {
  login: (username: string, password: string) =>
    api
      .post<LoginResponse>('/auth/login', { username, password })
      .then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const restaurantsApi = {
  list: () => api.get<Restaurant[]>('/restaurants').then((r) => r.data),
  current: () => api.get<Restaurant>('/restaurants/current').then((r) => r.data),
  updateCurrent: (input: Partial<CreateRestaurantInput>) =>
    api.patch<Restaurant>('/restaurants/current', input).then((r) => r.data),
  create: (input: CreateRestaurantInput) =>
    api.post<Restaurant>('/restaurants', input).then((r) => r.data),
  update: (id: string, input: Partial<CreateRestaurantInput>) =>
    api.patch<Restaurant>(`/restaurants/${id}`, input).then((r) => r.data),
  remove: (id: string) =>
    api.delete<Restaurant>(`/restaurants/${id}`).then((r) => r.data),
};

export const usersApi = {
  list: (restaurantId?: string) =>
    api
      .get<StaffUser[]>('/users', {
        params: restaurantId ? { restaurantId } : undefined,
      })
      .then((r) => r.data),
  create: (input: CreateUserInput) =>
    api.post<StaffUser>('/users', input).then((r) => r.data),
  update: (id: string, input: UpdateUserInput) =>
    api.patch<StaffUser>(`/users/${id}`, input).then((r) => r.data),
  remove: (id: string) =>
    api.delete<StaffUser>(`/users/${id}`).then((r) => r.data),
};

export const tablesApi = {
  list: (hall?: string) =>
    api
      .get<Table[]>('/tables', { params: hall ? { hall } : undefined })
      .then((r) => r.data),
  get: (id: string) => api.get<Table>(`/tables/${id}`).then((r) => r.data),
  create: (input: CreateTableInput) =>
    api.post<Table>('/tables', input).then((r) => r.data),
  remove: (id: string) => api.delete<Table>(`/tables/${id}`).then((r) => r.data),
  updateStatus: (id: string, status: Table['status']) =>
    api.patch<Table>(`/tables/${id}/status`, { status }).then((r) => r.data),
};

export const menuApi = {
  list: (params?: { category?: string; available?: boolean }) =>
    api
      .get<MenuItem[]>('/menu', {
        params: {
          category: params?.category,
          available: params?.available ? 'true' : undefined,
        },
      })
      .then((r) => r.data),
  create: (input: CreateMenuItemInput) =>
    api.post<MenuItem>('/menu', input).then((r) => r.data),
  upload: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return api
      .post<{ url: string }>('/menu/upload', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data);
  },
  remove: (id: string) => api.delete<MenuItem>(`/menu/${id}`).then((r) => r.data),
  setAvailability: (id: string, isAvailable: boolean) =>
    api
      .patch<MenuItem>(`/menu/${id}/availability/${isAvailable}`)
      .then((r) => r.data),
};

export const ordersApi = {
  list: (status?: OrderStatus) =>
    api
      .get<Order[]>('/orders', { params: status ? { status } : undefined })
      .then((r) => r.data),
  get: (id: string) => api.get<Order>(`/orders/${id}`).then((r) => r.data),
  create: (input: CreateOrderInput) =>
    api.post<Order>('/orders', input).then((r) => r.data),
  addItems: (id: string, items: CreateOrderInput['items']) =>
    api.patch<Order>(`/orders/${id}/items`, { items }).then((r) => r.data),
  kitchen: () => api.get<Order[]>('/orders/kitchen').then((r) => r.data),
  setStatus: (id: string, status: OrderStatus) =>
    api.patch<Order>(`/orders/${id}/status`, { status }).then((r) => r.data),
  setItemStatus: (id: string, itemId: string, status: string) =>
    api
      .patch(`/orders/${id}/items/${itemId}/status`, { status })
      .then((r) => r.data),
  pay: (id: string, input: PayOrderInput) =>
    api.patch<Order>(`/orders/${id}/pay`, input).then((r) => r.data),
  cancel: (id: string, reason: string) =>
    api.patch<Order>(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
};
