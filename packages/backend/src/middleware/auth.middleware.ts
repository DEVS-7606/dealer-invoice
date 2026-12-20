import type { Request, Response, NextFunction } from 'express';
import { supabase } from '../config/supabase.js';
import { TeamRepository } from '../repositories/team.repository.js';
import { resolveBusiness, type Role } from '../utils/business.js';

const teamRepository = new TeamRepository();

export interface AuthenticatedRequest extends Request {
  /** The business whose data this request reads and writes (the signed-in person's own, or one they were invited into) */
  userId: string;
  /** The signed-in person */
  actorId: string;
  role: Role;
  accessToken: string;
}

export async function authMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authHeader = req.headers.authorization;

  if (!authHeader?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized', message: 'Missing or invalid token' });
    return;
  }

  const token = authHeader.slice(7);

  try {
    // Verifies locally against cached JWKS with asymmetric signing keys; falls back to an Auth server call otherwise
    const { data, error } = await supabase.auth.getClaims(token);

    if (error || !data?.claims.sub) {
      res.status(401).json({ error: 'Unauthorized', message: 'Invalid token' });
      return;
    }

    const header = req.headers['x-business-id'];
    const business = await resolveBusiness(
      data.claims.sub,
      typeof header === 'string' ? header : undefined,
      (ownerId, memberId) => teamRepository.isMember(ownerId, memberId),
    );
    if (!business) {
      res.status(403).json({ error: 'BUSINESS_ACCESS_REVOKED', message: 'You no longer have access to this business' });
      return;
    }

    const authReq = req as AuthenticatedRequest;
    authReq.userId = business.ownerId;
    authReq.actorId = data.claims.sub;
    authReq.role = business.role;
    authReq.accessToken = token;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized', message: 'Token verification failed' });
  }
}
