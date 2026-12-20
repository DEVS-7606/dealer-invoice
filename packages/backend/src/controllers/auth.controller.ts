import type { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service.js";
import { TeamService } from "../services/team.service.js";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";

const authService = new AuthService();
const teamService = new TeamService();

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password } = req.body;
      const result = await authService.login(email, password);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async signup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, password, business_name, username } = req.body;
      const result = await authService.signup(
        email,
        password,
        business_name || "",
        username || email.split("@")[0],
      );
      res.status(201).json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async getSession(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const [result, businesses] = await Promise.all([
        authService.getSession(authReq.accessToken),
        teamService.getBusinesses(authReq.actorId),
      ]);
      res.json({ data: { ...result, businesses, active_business_id: authReq.userId, role: authReq.role } });
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const user = await authService.updateProfile(authReq.accessToken, req.body);
      res.json({ data: { user } });
    } catch (error) {
      next(error);
    }
  }

  async changePassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      const { current_password, new_password } = req.body;
      await authService.changePassword(authReq.accessToken, current_password, new_password);
      res.json({ data: { message: "Password updated" } });
    } catch (error) {
      next(error);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.refresh(req.body.refresh_token);
      res.json({ data: result });
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.requestPasswordReset(req.body.email);
      res.json({ data: { message: "If an account uses that email, a reset link is on its way" } });
    } catch (error) {
      next(error);
    }
  }

  async resendConfirmation(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.resendConfirmation(req.body.email);
      res.json({ data: { message: "If that account still needs confirming, an email is on its way" } });
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.resetPassword(req.body.token, req.body.new_password);
      res.json({ data: { message: "Password updated" } });
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const authReq = req as AuthenticatedRequest;
      await authService.logout(authReq.accessToken);
      res.json({ data: { message: "Logged out successfully" } });
    } catch (error) {
      next(error);
    }
  }
}
