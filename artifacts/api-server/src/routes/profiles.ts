import { Router } from "express";
import { db, profilesTable, schoolsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireSuperAdmin, type AuthRequest } from "../middlewares/requireAuth";
import { SetupProfileBody, UpdateProfileBody } from "@workspace/api-zod";

const router = Router();

router.get("/profiles/me", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const profiles = await db.select().from(profilesTable).where(eq(profilesTable.clerkUserId, userId)).limit(1);
  if (profiles.length === 0) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }
  const p = profiles[0];
  res.json({
    id: p.id,
    clerkUserId: p.clerkUserId,
    role: p.role,
    schoolId: p.schoolId ?? null,
    fullName: p.fullName,
    phone: p.phone,
    email: p.email,
  });
});

router.post("/profiles/me/setup", requireAuth, async (req: AuthRequest, res) => {
  const userId = req.userId!;
  const parsed = SetupProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const existing = await db.select().from(profilesTable).where(eq(profilesTable.clerkUserId, userId)).limit(1);

  let profile;
  if (existing.length > 0) {
    [profile] = await db.update(profilesTable)
      .set({ ...parsed.data, clerkUserId: userId })
      .where(eq(profilesTable.clerkUserId, userId))
      .returning();
  } else {
    [profile] = await db.insert(profilesTable)
      .values({ ...parsed.data, clerkUserId: userId })
      .returning();
  }

  res.json({
    id: profile.id,
    clerkUserId: profile.clerkUserId,
    role: profile.role,
    schoolId: profile.schoolId ?? null,
    fullName: profile.fullName,
    phone: profile.phone,
    email: profile.email,
  });
});

router.get("/profiles", requireSuperAdmin, async (req: AuthRequest, res) => {
  const profiles = await db
    .select({
      id: profilesTable.id,
      clerkUserId: profilesTable.clerkUserId,
      role: profilesTable.role,
      schoolId: profilesTable.schoolId,
      schoolName: schoolsTable.name,
      fullName: profilesTable.fullName,
      phone: profilesTable.phone,
      email: profilesTable.email,
    })
    .from(profilesTable)
    .leftJoin(schoolsTable, eq(profilesTable.schoolId, schoolsTable.id));

  res.json(profiles.map(p => ({
    ...p,
    schoolName: p.schoolName ?? null,
    schoolId: p.schoolId ?? null,
  })));
});

router.put("/profiles/:id", requireSuperAdmin, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const parsed = UpdateProfileBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [profile] = await db.update(profilesTable)
    .set(parsed.data)
    .where(eq(profilesTable.id, id))
    .returning();
  if (!profile) {
    res.status(404).json({ error: "Profile not found" });
    return;
  }
  res.json({
    id: profile.id,
    clerkUserId: profile.clerkUserId,
    role: profile.role,
    schoolId: profile.schoolId ?? null,
    fullName: profile.fullName,
    phone: profile.phone,
    email: profile.email,
  });
});

router.delete("/profiles/:id", requireSuperAdmin, async (req: AuthRequest, res) => {
  const { id } = req.params;
  await db.delete(profilesTable).where(eq(profilesTable.id, id));
  res.json({ message: "Profile deleted" });
});

export default router;
