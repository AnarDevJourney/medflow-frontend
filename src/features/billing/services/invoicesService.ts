import { api } from "@lib/api/client";
import type { Paginated } from "@models/api";
import type { ServiceCategory } from "./billingService";

export type InvoiceStatus = "DRAFT" | "ISSUED" | "PARTIALLY_PAID" | "PAID" | "CANCELLED";
// list tabs: a status, or UNPAID (issued + partly paid), OVERDUE
export type InvoiceFilter = InvoiceStatus | "UNPAID" | "OVERDUE";

export interface InvoiceItem {
  id: string;
  serviceCode: string;
  // the name as invoiced (English) + the service's local names
  description: string;
  nameAz: string | null;
  nameRu: string | null;
  category: ServiceCategory | null;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
}

// Money fields are exact decimals as text ("72.00")
export interface Invoice {
  id: string;
  invoiceNumber: string;
  encounterId: string;
  appointmentId: string;
  patientId: string;
  patientName: string;
  patientMrn: string;
  patientEmail: string | null;
  doctorName: string;
  departmentName: string;
  status: InvoiceStatus;
  subtotal: string;
  discountAmount: string;
  total: string;
  paidAmount: string;
  balance: string;
  isOverdue: boolean;
  currency: string;
  issuedAt: string | null;
  dueDate: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  createdAt: string;
  updatedAt: string;
  items: InvoiceItem[];
}

export type InvoiceCounts = Record<InvoiceFilter, number>;

export interface InvoiceQuery {
  page: number;
  limit: number;
  status?: InvoiceFilter;
  search?: string;
  patientId?: string;
  from?: string;
  to?: string;
  sort?: string;
}

export async function listInvoices(query: InvoiceQuery): Promise<Paginated<Invoice>> {
  const { data } = await api.get<Paginated<Invoice>>("/invoices", { params: query });
  return data;
}

export async function invoiceCounts(): Promise<InvoiceCounts> {
  const { data } = await api.get<InvoiceCounts>("/invoices/counts");
  return data;
}

export async function getInvoice(id: string): Promise<Invoice> {
  const { data } = await api.get<Invoice>(`/invoices/${id}`);
  return data;
}

// Draft only. The same service again adds to its quantity.
export async function addInvoiceItem(
  id: string,
  serviceCode: string,
  quantity = 1,
): Promise<Invoice> {
  const { data } = await api.post<Invoice>(`/invoices/${id}/items`, {
    serviceCode,
    quantity,
  });
  return data;
}

export async function setItemQuantity(
  id: string,
  itemId: string,
  quantity: number,
): Promise<Invoice> {
  const { data } = await api.patch<Invoice>(`/invoices/${id}/items/${itemId}`, {
    quantity,
  });
  return data;
}

export async function removeInvoiceItem(id: string, itemId: string): Promise<Invoice> {
  const { data } = await api.delete<Invoice>(`/invoices/${id}/items/${itemId}`);
  return data;
}

// An amount, never above the subtotal
export async function setDiscount(id: string, discountAmount: number): Promise<Invoice> {
  const { data } = await api.patch<Invoice>(`/invoices/${id}/discount`, {
    discountAmount,
  });
  return data;
}

// DRAFT → ISSUED (frozen, 14 days to pay)
export async function issueInvoice(id: string): Promise<Invoice> {
  const { data } = await api.patch<Invoice>(`/invoices/${id}/issue`);
  return data;
}

// A draft or an issued invoice without payments
export async function cancelInvoice(id: string, reason: string): Promise<Invoice> {
  const { data } = await api.patch<Invoice>(`/invoices/${id}/cancel`, { reason });
  return data;
}
