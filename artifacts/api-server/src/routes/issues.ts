import { Router } from "express";
import { db, issueRecordsTable, booksTable, studentsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, requireLibrarian, type AuthRequest } from "../middlewares/requireAuth";
import { IssueBookBody } from "@workspace/api-zod";

const router = Router();

async function issueToJson(record: typeof issueRecordsTable.$inferSelect) {
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, record.bookId)).limit(1);
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, record.studentId)).limit(1);
  return {
    id: record.id,
    schoolId: record.schoolId,
    bookId: record.bookId,
    studentId: record.studentId,
    issuedBy: record.issuedBy,
    issueDate: record.issueDate,
    dueDate: record.dueDate,
    returnDate: record.returnDate ?? null,
    fineAmount: parseFloat(record.fineAmount),
    status: record.status,
    bookTitle: book?.title ?? "",
    bookAuthor: book?.author ?? "",
    studentName: student?.name ?? "",
    studentRollNumber: student?.rollNumber ?? "",
    studentClass: student?.class ?? "",
    studentSection: student?.section ?? "",
  };
}

router.get("/issues", requireAuth, async (req: AuthRequest, res) => {
  const { schoolId, status, studentId } = req.query as Record<string, string | undefined>;
  const profile = req.profile;
  const effectiveSchoolId = profile?.role === "librarian_head" ? profile.schoolId ?? undefined : schoolId;

  const conditions = [];
  if (effectiveSchoolId) conditions.push(eq(issueRecordsTable.schoolId, effectiveSchoolId));
  if (status && ["issued", "returned", "overdue"].includes(status)) {
    conditions.push(eq(issueRecordsTable.status, status as "issued" | "returned" | "overdue"));
  }
  if (studentId) conditions.push(eq(issueRecordsTable.studentId, studentId));

  const records = conditions.length > 0
    ? await db
        .select({
          issue: issueRecordsTable,
          bookTitle: booksTable.title,
          bookAuthor: booksTable.author,
          studentName: studentsTable.name,
          studentRollNumber: studentsTable.rollNumber,
          studentClass: studentsTable.class,
          studentSection: studentsTable.section,
        })
        .from(issueRecordsTable)
        .leftJoin(booksTable, eq(issueRecordsTable.bookId, booksTable.id))
        .leftJoin(studentsTable, eq(issueRecordsTable.studentId, studentsTable.id))
        .where(and(...conditions))
        .orderBy(issueRecordsTable.createdAt)
    : await db
        .select({
          issue: issueRecordsTable,
          bookTitle: booksTable.title,
          bookAuthor: booksTable.author,
          studentName: studentsTable.name,
          studentRollNumber: studentsTable.rollNumber,
          studentClass: studentsTable.class,
          studentSection: studentsTable.section,
        })
        .from(issueRecordsTable)
        .leftJoin(booksTable, eq(issueRecordsTable.bookId, booksTable.id))
        .leftJoin(studentsTable, eq(issueRecordsTable.studentId, studentsTable.id))
        .orderBy(issueRecordsTable.createdAt);

  res.json(records.map(r => ({
    id: r.issue.id,
    schoolId: r.issue.schoolId,
    bookId: r.issue.bookId,
    studentId: r.issue.studentId,
    issuedBy: r.issue.issuedBy,
    issueDate: r.issue.issueDate,
    dueDate: r.issue.dueDate,
    returnDate: r.issue.returnDate ?? null,
    fineAmount: parseFloat(r.issue.fineAmount),
    status: r.issue.status,
    bookTitle: r.bookTitle ?? "",
    bookAuthor: r.bookAuthor ?? "",
    studentName: r.studentName ?? "",
    studentRollNumber: r.studentRollNumber ?? "",
    studentClass: r.studentClass ?? "",
    studentSection: r.studentSection ?? "",
  })));
});

router.post("/issues", requireLibrarian, async (req: AuthRequest, res) => {
  const parsed = IssueBookBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input" });
    return;
  }

  const profile = req.profile!;
  const { schoolId, bookId, studentId, dueDate } = parsed.data;

  // Check book availability
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, bookId)).limit(1);
  if (!book || book.availableCopies <= 0) {
    res.status(400).json({ error: "Book not available" });
    return;
  }

  const today = new Date().toISOString().split("T")[0];

  const [record] = await db.insert(issueRecordsTable).values({
    schoolId,
    bookId,
    studentId,
    issuedBy: profile.id,
    issueDate: today,
    dueDate,
    status: "issued",
    fineAmount: "0",
  }).returning();

  // Reduce available copies
  await db.update(booksTable)
    .set({ availableCopies: book.availableCopies - 1 })
    .where(eq(booksTable.id, bookId));

  res.status(201).json(await issueToJson(record));
});

router.post("/issues/:id/return", requireLibrarian, async (req: AuthRequest, res) => {
  const { id } = req.params;
  const [record] = await db.select().from(issueRecordsTable).where(eq(issueRecordsTable.id, id)).limit(1);
  if (!record) {
    res.status(404).json({ error: "Issue record not found" });
    return;
  }
  if (record.status === "returned") {
    res.status(400).json({ error: "Book already returned" });
    return;
  }

  const today = new Date().toISOString().split("T")[0];
  const dueDate = new Date(record.dueDate);
  const returnDate = new Date(today);

  // Fine: ₹2 per day overdue
  let fineAmount = 0;
  if (returnDate > dueDate) {
    const diffMs = returnDate.getTime() - dueDate.getTime();
    const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
    fineAmount = diffDays * 2;
  }

  const [updated] = await db.update(issueRecordsTable)
    .set({ returnDate: today, status: "returned", fineAmount: fineAmount.toString() })
    .where(eq(issueRecordsTable.id, id))
    .returning();

  // Restore available copies
  const [book] = await db.select().from(booksTable).where(eq(booksTable.id, record.bookId)).limit(1);
  if (book) {
    await db.update(booksTable)
      .set({ availableCopies: book.availableCopies + 1 })
      .where(eq(booksTable.id, record.bookId));
  }

  res.json(await issueToJson(updated));
});

router.delete("/issues/:id", requireLibrarian, async (req: AuthRequest, res) => {
  const { id } = req.params;
  await db.delete(issueRecordsTable).where(eq(issueRecordsTable.id, id));
  res.json({ message: "Issue record deleted" });
});

export default router;
