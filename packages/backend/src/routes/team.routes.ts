import { Router } from "express";
import { TeamController } from "../controllers/team.controller.js";
import { authMiddleware } from "../middleware/auth.middleware.js";
import { ownerOnly } from "../middleware/role.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { acceptInviteSchema, inviteSchema } from "../validation/team.schema.js";

const router = Router();
const team = new TeamController();

router.use(authMiddleware);

// Open to any signed-in person: they are not a member yet
router.post("/accept", validate(acceptInviteSchema), (req, res, next) => team.accept(req, res, next));

router.get("/", ownerOnly, (req, res, next) => team.getTeam(req, res, next));
router.post("/invites", ownerOnly, validate(inviteSchema), (req, res, next) => team.invite(req, res, next));
router.delete("/invites/:id", ownerOnly, (req, res, next) => team.revokeInvite(req, res, next));
router.delete("/members/:userId", ownerOnly, (req, res, next) => team.removeMember(req, res, next));

export default router;
