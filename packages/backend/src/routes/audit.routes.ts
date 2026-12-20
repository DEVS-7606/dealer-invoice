import { Router } from "express";
import { getAudit } from "../controllers/audit.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

// Open to accountants too: reading the trail is part of their role
router.get("/", authMiddleware, getAudit);

export default router;
