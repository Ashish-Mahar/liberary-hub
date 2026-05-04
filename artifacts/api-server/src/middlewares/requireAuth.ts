import { getAuth } from "@clerk/express";
import type { Request, Response, NextFunction } from "express";
import { db } from "@workspace/db";
import { profilesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export interface AuthRequest extends Request {
  userId?: string;
  profile?: typeof profilesTable.$inferSelect;
}

export const requireAuth = async (req: AuthRequest, res: Response, next: NextFunction) => {
  const auth = getAuth(req);
  const userId = auth?.userId;
  if (!userId) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  req.userId = userId;

  const profiles = await db.select().from(profilesTable).where(eq(profilesTable.clerkUserId, userId)).limit(1);
  if (profiles.length > 0) {
    req.profile = profiles[0];
  }

  next();
};

export const requireSuperAdmin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  await requireAuth(req, res, () => {
    if (!req.profile || req.profile.role !== "super_admin") {
      res.status(403).json({ error: "Forbidden: Super admin only" });
      return;
    }
    next();
  });
};

export const requireLibrarian = async (req: AuthRequest, res: Response, next: NextFunction) => {
  await requireAuth(req, res, () => {
    if (!req.profile) {
      res.status(403).json({ error: "Forbidden: Profile not set up" });
      return;
    }
    next();
  });
};
