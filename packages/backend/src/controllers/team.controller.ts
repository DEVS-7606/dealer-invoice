import type { NextFunction, Request, Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth.middleware.js";
import { AuthRepository } from "../repositories/auth.repository.js";
import { auditRequest } from "../services/audit.service.js";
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
      const invite = await teamService.invite((req as AuthenticatedRequest).userId, req.body.email);
      await auditRequest(req, "team.invited", "team", null, invite.email);
      res.status(201).json({ data: invite });
    } catch (e) {
      next(e);
    }
  }

  async revokeInvite(req: Request, res: Response, next: NextFunction) {
    try {
      await teamService.revokeInvite((req as AuthenticatedRequest).userId, String(req.params.id));
      await auditRequest(req, "team.invite_cancelled", "team", String(req.params.id), null);
      res.json({ data: { ok: true } });
    } catch (e) {
      next(e);
    }
  }

  async removeMember(req: Request, res: Response, next: NextFunction) {
    try {
      await teamService.removeMember((req as AuthenticatedRequest).userId, String(req.params.userId));
      await auditRequest(req, "team.member_removed", "team", String(req.params.userId), null);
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
