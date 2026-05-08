import { Router, type IRouter } from "express";
import { db, checkinsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreateCheckinBody,
  UpdateCheckinBody,
  GetCheckinParams,
  UpdateCheckinParams,
  DeleteCheckinParams,
  ListCheckinsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getCoachId(req: any): number | null {
  return req.session?.userId ?? null;
}

router.get("/checkins", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const queryParams = ListCheckinsQueryParams.safeParse(req.query);
  if (!queryParams.success) { res.status(400).json({ error: queryParams.error.message }); return; }

  let checkins;
  if (queryParams.data.clientId) {
    checkins = await db.select().from(checkinsTable).where(
      and(eq(checkinsTable.coachId, coachId), eq(checkinsTable.clientId, queryParams.data.clientId))
    );
  } else {
    checkins = await db.select().from(checkinsTable).where(eq(checkinsTable.coachId, coachId));
  }
  res.json(checkins);
});

router.post("/checkins", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const parsed = CreateCheckinBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [checkin] = await db.insert(checkinsTable).values({
    ...parsed.data,
    coachId,
    workoutCompleted: parsed.data.workoutCompleted ?? false,
    mealsFollowed: parsed.data.mealsFollowed ?? false,
  }).returning();
  res.status(201).json(checkin);
});

router.get("/checkins/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = GetCheckinParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [checkin] = await db.select().from(checkinsTable).where(
    and(eq(checkinsTable.id, params.data.id), eq(checkinsTable.coachId, coachId))
  );
  if (!checkin) { res.status(404).json({ error: "Check-in not found" }); return; }

  res.json(checkin);
});

router.patch("/checkins/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = UpdateCheckinParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateCheckinBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [checkin] = await db.update(checkinsTable)
    .set(parsed.data)
    .where(and(eq(checkinsTable.id, params.data.id), eq(checkinsTable.coachId, coachId)))
    .returning();
  if (!checkin) { res.status(404).json({ error: "Check-in not found" }); return; }

  res.json(checkin);
});

router.delete("/checkins/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = DeleteCheckinParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db.delete(checkinsTable)
    .where(and(eq(checkinsTable.id, params.data.id), eq(checkinsTable.coachId, coachId)))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Check-in not found" }); return; }

  res.sendStatus(204);
});

export default router;
