import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";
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

router.post(
  "/login",
  validate(loginSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.login(req, res, next),
);
router.post(
  "/signup",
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
  validate(emailSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.forgotPassword(req, res, next),
);
router.post(
  "/resend-confirmation",
  validate(emailSchema),
  (req: Request, res: Response, next: NextFunction) =>
    authController.resendConfirmation(req, res, next),
);
router.post(
  "/reset-password",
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
