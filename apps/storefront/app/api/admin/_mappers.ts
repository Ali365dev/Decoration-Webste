import { toDashboardPaymentStatus } from "../../../lib/payment-status";

export interface OrderRow {
  id: string;
  number: string;
  status: string;
  total: number | string;
  createdAt: Date;
  customerEmail: string | null;
  customerName: string | null;
  customerId?: string | null;
  paymentStatus?: string | null;
  paymentMethod?: string | null;
  receiptPath?: string | null;
  paymentId?: string | null;
}

export interface CustomerRow {
  id: string;
  email: string;
  fullName: string | null;
  phone: string | null;
  city: string | null;
  createdAt: Date;
  orderCount: number;
  totalSpent: number;
}

export interface VariantRow {
  id: string;
  productId: string;
  sku: string | null;
  inventoryQuantity: number;
  price: number | string;
  productName: string;
  productSlug: string;
  productStatus: string;
}

export function mapOrderRow(row: OrderRow) {
  return {
    id: row.id,
    orderNumber: row.number,
    status: row.status,
    total: Number(row.total),
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    customerName: row.customerName ?? "Guest",
    customerId: row.customerId ?? null,
    customerEmail: row.customerEmail ?? "",
    paymentStatus: toDashboardPaymentStatus(row.paymentStatus),
    paymentMethod: row.paymentMethod ?? "cod",
    receiptPath: row.receiptPath ?? null,
    paymentId: row.paymentId ?? null,
  };
}

export function mapCustomerRow(row: CustomerRow) {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName ?? "",
    phone: row.phone ?? "",
    city: row.city ?? "",
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    orderCount: Number(row.orderCount ?? 0),
    totalSpent: Number(row.totalSpent ?? 0),
  };
}

export function mapVariantRow(row: VariantRow) {
  return {
    id: row.id,
    productId: row.productId,
    sku: row.sku ?? "",
    stock: Number(row.inventoryQuantity),
    price: Number(row.price),
    productName: row.productName,
    productSlug: row.productSlug,
    productStatus: row.productStatus,
  };
}

export interface PaymentRow {
  id: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  method: string;
  amount: number | string;
  transactionId: string | null;
  receiptPath: string | null;
  createdAt: Date;
  contactName: string | null;
  accountName: string | null;
  phone: string | null;
}

export function mapPaymentRow(row: PaymentRow) {
  return {
    id: row.id,
    orderId: row.orderId,
    orderNumber: row.orderNumber,
    orderStatus: row.orderStatus,
    method: row.method,
    amount: Number(row.amount),
    transactionId: row.transactionId ?? "",
    receiptPath: row.receiptPath ?? null,
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : row.createdAt,
    customerName: row.contactName ?? row.accountName ?? "Guest",
    phone: row.phone ?? "",
  };
}
