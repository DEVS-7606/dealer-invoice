import { InvoiceRepository } from '../repositories/invoice.repository.js';
import { VendorRepository } from '../repositories/vendor.repository.js';
import { buildLedger } from '../utils/ledger.js';
import type { CreateVendorRequest, UpdateVendorRequest } from '@invoice-management/shared';

const vendorRepository = new VendorRepository();
const invoiceRepository = new InvoiceRepository();

export class VendorService {
  async getVendors(userId: string) {
    return vendorRepository.findAll(userId);
  }

  // shortcut: summed in JS after fetching unpaid rows; move to a SQL view/RPC when one account has thousands of open invoices
  async getLedger(userId: string) {
    const rows = await invoiceRepository.findOpenForLedger(userId);
    return buildLedger(rows, new Date().toISOString().slice(0, 10));
  }

  async getVendorById(vendorId: string, userId: string) {
    return vendorRepository.findById(vendorId, userId);
  }

  async createVendor(userId: string, request: CreateVendorRequest) {
    return vendorRepository.create({
      ...request,
      user_id: userId,
    });
  }

  async updateVendor(vendorId: string, userId: string, request: UpdateVendorRequest) {
    return vendorRepository.update(vendorId, userId, { ...request });
  }

  async deleteVendor(vendorId: string, userId: string) {
    return vendorRepository.delete(vendorId, userId);
  }
}
