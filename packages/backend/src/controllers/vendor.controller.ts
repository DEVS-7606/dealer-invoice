import type { Request, Response, NextFunction } from "express";
import { VendorService } from "../services/vendor.service.js";
import { auditRequest, summarizeChanges } from "../services/audit.service.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";

const vendorService = new VendorService();

export class VendorController {
  async getAll(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const vendors = await vendorService.getVendors(authReq.userId);
      res.json({ data: vendors });
    } catch (error) {
      next(error);
    }
  }

  async getLedger(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      res.json({ data: await vendorService.getLedger(authReq.userId) });
    } catch (error) {
      next(error);
    }
  }

  async getById(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const vendor = await vendorService.getVendorById(
        String(req.params.id),
        authReq.userId,
      );
      res.json({ data: vendor });
    } catch (error) {
      next(error);
    }
  }

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const vendor = await vendorService.createVendor(authReq.userId, req.body);
      await auditRequest(req, "vendor.created", "vendor", vendor.id, vendor.name);
      res.status(201).json({ data: vendor });
    } catch (error) {
      next(error);
    }
  }

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const vendor = await vendorService.updateVendor(
        String(req.params.id),
        authReq.userId,
        req.body,
      );
      await auditRequest(req, "vendor.updated", "vendor", vendor.id, vendor.name, summarizeChanges(req.body));
      res.json({ data: vendor });
    } catch (error) {
      next(error);
    }
  }

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const label = await vendorService.deleteVendor(String(req.params.id), authReq.userId);
      if (label !== null) await auditRequest(req, "vendor.deleted", "vendor", String(req.params.id), label);
      res.json({ data: { message: "Vendor deleted successfully" } });
    } catch (error) {
      next(error);
    }
  }
}
