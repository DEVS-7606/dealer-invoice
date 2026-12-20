import { Router } from "express";
import auditRoutes from "./audit.routes.js";
import authRoutes from "./auth.routes.js";
import healthRoutes from "./health.routes.js";
import invoiceRoutes from "./invoice.routes.js";
import teamRoutes from "./team.routes.js";
import vendorRoutes from "./vendor.routes.js";
import webhookRoutes from "./webhook.routes.js";

const router = Router();

router.use("/health", healthRoutes);
router.use("/audit", auditRoutes);
router.use("/auth", authRoutes);
router.use("/invoices", invoiceRoutes);
router.use("/team", teamRoutes);
router.use("/vendors", vendorRoutes);
router.use("/webhook", webhookRoutes);

export default router;
