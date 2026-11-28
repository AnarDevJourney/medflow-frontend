import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  addInvoiceItem,
  cancelInvoice,
  getInvoice,
  getRevenue,
  payInvoice,
  invoiceCounts,
  issueInvoice,
  listInvoices,
  removeInvoiceItem,
  setDiscount,
  setItemQuantity,
  type Invoice,
  type InvoiceQuery,
  type PaymentMethod,
} from "../services/invoicesService";

export const invoicesKey = ["billing", "invoices"] as const;

export function useInvoices(query: InvoiceQuery) {
  return useQuery({
    queryKey: [...invoicesKey, "list", query],
    queryFn: () => listInvoices(query),
    placeholderData: (previous) => previous,
  });
}

export function useInvoiceCounts() {
  return useQuery({ queryKey: [...invoicesKey, "counts"], queryFn: invoiceCounts });
}

export function useInvoice(id: string | null) {
  return useQuery({
    queryKey: [...invoicesKey, "one", id],
    queryFn: () => getInvoice(id!),
    enabled: Boolean(id),
  });
}

// Every change answers with the whole invoice: store it, refresh the lists
export function useInvoiceActions() {
  const queryClient = useQueryClient();
  const done = (invoice: Invoice) => {
    queryClient.setQueryData([...invoicesKey, "one", invoice.id], invoice);
    void queryClient.invalidateQueries({ queryKey: [...invoicesKey, "list"] });
    void queryClient.invalidateQueries({ queryKey: [...invoicesKey, "counts"] });
  };
  return {
    addItem: useMutation({
      mutationFn: ({
        id,
        code,
        quantity,
      }: {
        id: string;
        code: string;
        quantity?: number;
      }) => addInvoiceItem(id, code, quantity),
      onSuccess: done,
    }),
    setQuantity: useMutation({
      mutationFn: ({
        id,
        itemId,
        quantity,
      }: {
        id: string;
        itemId: string;
        quantity: number;
      }) => setItemQuantity(id, itemId, quantity),
      onSuccess: done,
    }),
    removeItem: useMutation({
      mutationFn: ({ id, itemId }: { id: string; itemId: string }) =>
        removeInvoiceItem(id, itemId),
      onSuccess: done,
    }),
    discount: useMutation({
      mutationFn: ({ id, amount }: { id: string; amount: number }) =>
        setDiscount(id, amount),
      onSuccess: done,
    }),
    issue: useMutation({ mutationFn: issueInvoice, onSuccess: done }),
    pay: useMutation({
      mutationFn: ({
        id,
        ...body
      }: {
        id: string;
        amount: number;
        method: PaymentMethod;
        reference?: string | null;
      }) => payInvoice(id, body),
      onSuccess: (invoice: Invoice) => {
        done(invoice);
        void queryClient.invalidateQueries({ queryKey: ["billing", "revenue"] });
      },
    }),
    cancel: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) =>
        cancelInvoice(id, reason),
      onSuccess: done,
    }),
  };
}

export function useRevenue(from?: string, to?: string) {
  return useQuery({
    queryKey: ["billing", "revenue", from ?? "", to ?? ""],
    queryFn: () => getRevenue(from, to),
    staleTime: 60_000,
  });
}
