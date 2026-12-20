import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { AuthRepository } from "../repositories/auth.repository.js";
import { TeamService } from "../services/team.service.js";

const teamService = new TeamService();
const authRepository = new AuthRepository();

// userId is the business being worked on; actorId is the signed-in person
export class TeamController {
  async getTeam(req: Request, res: Response, next: NextFunction) {
    try {
      res.json({ data: await teamService.getTeam((req as AuthenticatedRequest).userId) });
    } catch (e) {
      next(e);
    }
  }

  async invite(req: Request, res: Response, next: NextFunction) {
    try {
      res.status(201).json({ data: await teamService.invite((req as AuthenticatedRequest).userId, req.body.email) });
    } catch (e) {
      next(e);
    }
  }

  async revokeInvite(req: Request, res: Response, next: NextFunction) {
    try {
      await teamService.revokeInvite((req as AuthenticatedRequest).userId, String(req.params.id));
      res.json({ data: { ok: true } });
    } catch (e) {
      next(e);
    }
  }

  async removeMember(req: Request, res: Response, next: NextFunction) {
    try {
      await teamService.removeMember((req as AuthenticatedRequest).userId, String(req.params.userId));
      res.json({ data: { ok: true } });
    } catch (e) {
      next(e);
    }
  }

  async accept(req: Request, res: Response, next: NextFunction) {
    try {
      const { actorId, accessToken } = req as AuthenticatedRequest;
      const user = await authRepository.getUser(accessToken);
      res.json({ data: await teamService.acceptInvite(actorId, user.email || "", req.body.token) });
    } catch (e) {
      next(e);
    }
  }
}
