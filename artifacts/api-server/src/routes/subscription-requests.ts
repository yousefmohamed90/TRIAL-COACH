import { Router, type IRouter } from "express";
import { db, subscriptionRequestsTable } from "@workspace/db";
import { eq, and, desc } from "drizzle-orm";

const router: IRouter = Router();

function getCoachId(req: any): number | null {
  return req.session?.userId ?? null;
}

router.post("/public/subscribe", async (req, res): Promise<void> => {
  const { name, email, phone, countryCode, package: pkg, paymentMethod, notes, coachId } = req.body ?? {};

  if (!name || typeof name !== "string" || name.trim().length < 2) {
    res.status(400).json({ error: "Name is required" }); return;
  }
  if (!email || typeof email !== "string" || !email.includes("@")) {
    res.status(400).json({ error: "Valid email is required" }); return;
  }
  if (!phone || typeof phone !== "string") {
    res.status(400).json({ error: "Phone is required" }); return;
  }
  if (!pkg || typeof pkg !== "string") {
    res.status(400).json({ error: "Package is required" }); return;
  }
  if (!paymentMethod || typeof paymentMethod !== "string") {
    res.status(400).json({ error: "Payment method is required" }); return;
  }

  const resolvedCoachId = typeof coachId === "number" ? coachId : 1;

  const [request] = await db.insert(subscriptionRequestsTable).values({
    name: name.trim(),
    email: email.trim(),
    phone: phone.trim(),
    countryCode: typeof countryCode === "string" ? countryCode : "+966",
    package: pkg,
    paymentMethod,
    notes: notes ?? null,
    coachId: resolvedCoachId,
    status: "pending",
  }).returning();

  res.status(201).json({ success: true, id: request.id });
});

router.get("/subscription-requests", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const requests = await db.select()
    .from(subscriptionRequestsTable)
    .where(eq(subscriptionRequestsTable.coachId, coachId))
    .orderBy(desc(subscriptionRequestsTable.createdAt));

  res.json(requests);
});

router.patch("/subscription-requests/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const { status, notes } = req.body ?? {};
  if (!["pending", "approved", "rejected"].includes(status)) {
    res.status(400).json({ error: "Invalid status" }); return;
  }

  const update: Record<string, unknown> = { status };
  if (typeof notes === "string") update.notes = notes;

  const [updated] = await db.update(subscriptionRequestsTable)
    .set(update)
    .where(and(eq(subscriptionRequestsTable.id, id), eq(subscriptionRequestsTable.coachId, coachId)))
    .returning();

  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

router.delete("/subscription-requests/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }

  const [deleted] = await db.delete(subscriptionRequestsTable)
    .where(and(eq(subscriptionRequestsTable.id, id), eq(subscriptionRequestsTable.coachId, coachId)))
    .returning();

  if (!deleted) { res.status(404).json({ error: "Not found" }); return; }
  res.sendStatus(204);
});

export default router;
