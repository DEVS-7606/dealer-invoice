import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
import { rateLimit } from "express-rate-limit";
import { AuthController } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  changePasswordSchema,
  emailSchema,
  loginSchema,
  refreshSchema,
  resetPasswordSchema,
  signupSchema,
  updateProfileSchema,
} from "../validation/auth.schema.js";

const router = Router();
const authController = new AuthController();

// shortcut: counts live in each serverless instance's memory, so the cap is per instance; move to a shared store (Upstash/Redis) if abuse shows up
const credentialLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { error: "TOO_MANY_REQUESTS", message: "Too many attempts, try again in a few minutes" },
});

router.post(
  "/login",
  credentialLimit,
  validate(loginSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.login(req, res, next),
);
router.post(
  "/signup",
  credentialLimit,
  validate(signupSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.signup(req, res, next),
);
router.post(
  "/refresh",
  validate(refreshSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.refresh(req, res, next),
);
router.post(
  "/forgot-password",
  credentialLimit,
  validate(emailSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.forgotPassword(req, res, next),
);
router.post(
  "/resend-confirmation",
  credentialLimit,
  validate(emailSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.resendConfirmation(req, res, next),
);
router.post(
  "/reset-password",
  credentialLimit,
  validate(resetPasswordSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.resetPassword(req, res, next),
);
router.get(
  "/session",
  authMiddleware,
  (req: Request, res: Response, next: NextFunction) =>
    authController.getSession(req, res, next),
);
router.patch(
  "/profile",
  authMiddleware,
  validate(updateProfileSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.updateProfile(req, res, next),
);
router.post(
  "/password",
  authMiddleware,
  validate(changePasswordSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.changePassword(req, res, next),
);
router.post(
  "/logout",
  authMiddleware,
  (req: Request, res: Response, next: NextFunction) =>
    authController.logout(req, res, next),
);

export default router;
