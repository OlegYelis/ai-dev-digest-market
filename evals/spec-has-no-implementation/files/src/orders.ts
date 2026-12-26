export type OrderStatus = 'pending' | 'shipped' | 'cancelled';

export interface Order {
  id: string;
  customerId: string;
  status: OrderStatus;
}

const orders = new Map<string, Order>();

export const findOrder = (id: string) => orders.get(id);
export const saveOrder = (order: Order) => void orders.set(order.id, order);
