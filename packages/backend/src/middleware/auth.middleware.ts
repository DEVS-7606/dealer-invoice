import type { Request, Response, NextFunction } from 'express';
import { supabase } from '../config/supabase.js';

export interface AuthenticatedRequest extends Request {
  userId: string;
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

    (req as AuthenticatedRequest).userId = data.claims.sub;
    (req as AuthenticatedRequest).accessToken = token;
    next();
  } catch {
    res.status(401).json({ error: 'Unauthorized', message: 'Token verification failed' });
  }
}
