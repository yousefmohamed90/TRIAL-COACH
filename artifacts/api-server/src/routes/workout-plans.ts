import { Router, type IRouter } from "express";
import { db, workoutPlansTable, exercisesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreateWorkoutPlanBody,
  UpdateWorkoutPlanBody,
  GetWorkoutPlanParams,
  UpdateWorkoutPlanParams,
  DeleteWorkoutPlanParams,
  ListExercisesParams,
  CreateExerciseParams,
  CreateExerciseBody,
  UpdateExerciseParams,
  UpdateExerciseBody,
  DeleteExerciseParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getCoachId(req: any): number | null {
  return req.session?.userId ?? null;
}

router.get("/workout-plans", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const plans = await db.select().from(workoutPlansTable).where(eq(workoutPlansTable.coachId, coachId));
  res.json(plans);
});

router.post("/workout-plans", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const parsed = CreateWorkoutPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.insert(workoutPlansTable).values({
    ...parsed.data,
    coachId,
    isTemplate: parsed.data.isTemplate ?? false,
  }).returning();
  res.status(201).json(plan);
});

router.get("/workout-plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = GetWorkoutPlanParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [plan] = await db.select().from(workoutPlansTable).where(
    and(eq(workoutPlansTable.id, params.data.id), eq(workoutPlansTable.coachId, coachId))
  );
  if (!plan) { res.status(404).json({ error: "Workout plan not found" }); return; }

  res.json(plan);
});

router.patch("/workout-plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = UpdateWorkoutPlanParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateWorkoutPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.update(workoutPlansTable)
    .set(parsed.data)
    .where(and(eq(workoutPlansTable.id, params.data.id), eq(workoutPlansTable.coachId, coachId)))
    .returning();
  if (!plan) { res.status(404).json({ error: "Workout plan not found" }); return; }

  res.json(plan);
});

router.delete("/workout-plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = DeleteWorkoutPlanParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db.delete(workoutPlansTable)
    .where(and(eq(workoutPlansTable.id, params.data.id), eq(workoutPlansTable.coachId, coachId)))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Workout plan not found" }); return; }

  res.sendStatus(204);
});

// Exercises
router.get("/workout-plans/:planId/exercises", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = ListExercisesParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const exercises = await db.select().from(exercisesTable).where(eq(exercisesTable.workoutPlanId, params.data.planId));
  res.json(exercises);
});

router.post("/workout-plans/:planId/exercises", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = CreateExerciseParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = CreateExerciseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [exercise] = await db.insert(exercisesTable).values({
    ...parsed.data,
    workoutPlanId: params.data.planId,
    orderIndex: parsed.data.orderIndex ?? 0,
  }).returning();
  res.status(201).json(exercise);
});

router.patch("/exercises/:id", async (req, res): Promise<void> => {
  const params = UpdateExerciseParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateExerciseBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [exercise] = await db.update(exercisesTable)
    .set(parsed.data)
    .where(eq(exercisesTable.id, params.data.id))
    .returning();
  if (!exercise) { res.status(404).json({ error: "Exercise not found" }); return; }

  res.json(exercise);
});

router.delete("/exercises/:id", async (req, res): Promise<void> => {
  const params = DeleteExerciseParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db.delete(exercisesTable)
    .where(eq(exercisesTable.id, params.data.id))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Exercise not found" }); return; }

  res.sendStatus(204);
});

export default router;
