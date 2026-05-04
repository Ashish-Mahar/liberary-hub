import { Router } from "express";
import { db, schoolsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, requireSuperAdmin, type AuthRequest } from "../middlewares/requireAuth";
import { CreateSchoolBody, UpdateSchoolBody } from "@workspace/api-zod";

const router = Router();

router.get("/schools", requireAuth, async (req, res) => {
  const schools = await db.select().from(schoolsTable).orderBy(schoolsTable.createdAt);
  res.json(schools.map(s => ({
    id: s.id,
    name: s.name,
    address: s.address,
    contactEmail: s.contactEmail,
    createdAt: s.createdAt.toISOString(),
  })));
});

router.get("/schools/:id", requireAuth, async (req, res) => {
  const { id } = req.params;
  const schools = await db.select().from(schoolsTable).where(eq(schoolsTable.id, id)).limit(1);
  if (schools.length === 0) {
    res.status(404).json({ error: "School not found" });
    return;
  }
  const s = schools[0];
  res.json({ id: s.id, name: s.name, address: s.address, contactEmail: s.contactEmail, createdAt: s.createdAt.toISOString() });
});

router.post("/schools", requireSuperAdmin, async (req: AuthRequest, res) => {
  const parsed = CreateSchoolBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [school] = await db.insert(schoolsTable).values(parsed.data).returning();
  res.status(201).json({ id: school.id, name: school.name, address: school.address, contactEmail: school.contactEmail, createdAt: school.createdAt.toISOString() });
});

router.put("/schools/:id", requireSuperAdmin, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const parsed = UpdateSchoolBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }
  const [school] = await db.update(schoolsTable).set(parsed.data).where(eq(schoolsTable.id, id)).returning();
  if (!school) {
    res.status(404).json({ error: "School not found" });
    return;
  }
  res.json({ id: school.id, name: school.name, address: school.address, contactEmail: school.contactEmail, createdAt: school.createdAt.toISOString() });
});

router.delete("/schools/:id", requireSuperAdmin, async (req: AuthRequest, res) => {
  const { id } = req.params;
  await db.delete(schoolsTable).where(eq(schoolsTable.id, id));
  res.json({ message: "School deleted" });
});

export default router;
