import { apiClient } from '@/services/api-client';
import type {
  InvoiceWithVendor,
  InvoiceFilters,
  PaginatedInvoices,
  DashboardStats,
  CreateInvoiceRequest,
  UpdateInvoiceRequest,
} from '@/types';

const EXPORT_PAGE_SIZE = 100; // backend max limit

export const invoiceApi = {
  async getAll(filters: InvoiceFilters = {}): Promise<PaginatedInvoices> {
    const params: Record<string, string> = {};

    if (filters.search) params.search = filters.search;
    if (filters.status) params.status = filters.status;
    if (filters.source) params.source = filters.source;
    if (filters.vendor_id) params.vendor_id = filters.vendor_id;
    if (filters.date_from) params.date_from = filters.date_from;
    if (filters.date_to) params.date_to = filters.date_to;
    if (filters.page) params.page = String(filters.page);
    if (filters.limit) params.limit = String(filters.limit);

    return apiClient.get<PaginatedInvoices>('/invoices', params);
  },

  async getById(id: string): Promise<InvoiceWithVendor> {
    return apiClient.get<InvoiceWithVendor>(`/invoices/${id}`);
  },

  async create(data: CreateInvoiceRequest): Promise<InvoiceWithVendor> {
    return apiClient.post<InvoiceWithVendor>('/invoices', { ...data });
  },

  async update(id: string, data: UpdateInvoiceRequest): Promise<InvoiceWithVendor> {
    return apiClient.patch<InvoiceWithVendor>(`/invoices/${id}`, { ...data });
  },

  async remove(id: string): Promise<void> {
    await apiClient.delete(`/invoices/${id}`);
  },

  /** Every invoice matching the filters, fetched page by page (for CSV export). */
  async getAllPages(filters: InvoiceFilters = {}): Promise<InvoiceWithVendor[]> {
    const all: InvoiceWithVendor[] = [];
    for (let page = 1; ; page++) {
      const result = await this.getAll({ ...filters, page, limit: EXPORT_PAGE_SIZE });
      all.push(...result.invoices);
      if (page >= result.totalPages) return all;
    }
  },

  async sendReminder(id: string): Promise<void> {
    await apiClient.post(`/invoices/${id}/reminder`, {});
  },

  async getStats(): Promise<DashboardStats> {
    return apiClient.get<DashboardStats>('/invoices/stats');
  },
};
