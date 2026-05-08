import { Router, type IRouter } from "express";
import { db, subscriptionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreateSubscriptionBody,
  UpdateSubscriptionBody,
  UpdateSubscriptionParams,
  DeleteSubscriptionParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getCoachId(req: any): number | null {
  return req.session?.userId ?? null;
}

router.get("/subscriptions", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const subs = await db.select().from(subscriptionsTable).where(eq(subscriptionsTable.coachId, coachId));
  res.json(subs);
});

router.post("/subscriptions", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const parsed = CreateSubscriptionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [sub] = await db.insert(subscriptionsTable).values({
    ...parsed.data,
    coachId,
    status: parsed.data.status ?? "active",
  }).returning();
  res.status(201).json(sub);
});

router.patch("/subscriptions/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = UpdateSubscriptionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateSubscriptionBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [sub] = await db.update(subscriptionsTable)
    .set(parsed.data)
    .where(and(eq(subscriptionsTable.id, params.data.id), eq(subscriptionsTable.coachId, coachId)))
    .returning();
  if (!sub) { res.status(404).json({ error: "Subscription not found" }); return; }

  res.json(sub);
});

router.delete("/subscriptions/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = DeleteSubscriptionParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db.delete(subscriptionsTable)
    .where(and(eq(subscriptionsTable.id, params.data.id), eq(subscriptionsTable.coachId, coachId)))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Subscription not found" }); return; }

  res.sendStatus(204);
});

export default router;
