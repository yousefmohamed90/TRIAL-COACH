import { Router, type IRouter } from "express";
import { db, mealPlansTable, mealsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  CreateMealPlanBody,
  UpdateMealPlanBody,
  GetMealPlanParams,
  UpdateMealPlanParams,
  DeleteMealPlanParams,
  ListMealsParams,
  CreateMealParams,
  CreateMealBody,
  UpdateMealParams,
  UpdateMealBody,
  DeleteMealParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getCoachId(req: any): number | null {
  return req.session?.userId ?? null;
}

router.get("/meal-plans", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const plans = await db.select().from(mealPlansTable).where(eq(mealPlansTable.coachId, coachId));
  res.json(plans);
});

router.post("/meal-plans", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const parsed = CreateMealPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.insert(mealPlansTable).values({
    ...parsed.data,
    coachId,
    isTemplate: parsed.data.isTemplate ?? false,
  }).returning();
  res.status(201).json(plan);
});

router.get("/meal-plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = GetMealPlanParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [plan] = await db.select().from(mealPlansTable).where(
    and(eq(mealPlansTable.id, params.data.id), eq(mealPlansTable.coachId, coachId))
  );
  if (!plan) { res.status(404).json({ error: "Meal plan not found" }); return; }

  res.json(plan);
});

router.patch("/meal-plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = UpdateMealPlanParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateMealPlanBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [plan] = await db.update(mealPlansTable)
    .set(parsed.data)
    .where(and(eq(mealPlansTable.id, params.data.id), eq(mealPlansTable.coachId, coachId)))
    .returning();
  if (!plan) { res.status(404).json({ error: "Meal plan not found" }); return; }

  res.json(plan);
});

router.delete("/meal-plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const params = DeleteMealPlanParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db.delete(mealPlansTable)
    .where(and(eq(mealPlansTable.id, params.data.id), eq(mealPlansTable.coachId, coachId)))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Meal plan not found" }); return; }

  res.sendStatus(204);
});

// Meals
router.get("/meal-plans/:planId/meals", async (req, res): Promise<void> => {
  const params = ListMealsParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const meals = await db.select().from(mealsTable).where(eq(mealsTable.mealPlanId, params.data.planId));
  res.json(meals);
});

router.post("/meal-plans/:planId/meals", async (req, res): Promise<void> => {
  const params = CreateMealParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = CreateMealBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [meal] = await db.insert(mealsTable).values({
    ...parsed.data,
    mealPlanId: params.data.planId,
    orderIndex: parsed.data.orderIndex ?? 0,
  }).returning();
  res.status(201).json(meal);
});

router.patch("/meals/:id", async (req, res): Promise<void> => {
  const params = UpdateMealParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const parsed = UpdateMealBody.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }

  const [meal] = await db.update(mealsTable)
    .set(parsed.data)
    .where(eq(mealsTable.id, params.data.id))
    .returning();
  if (!meal) { res.status(404).json({ error: "Meal not found" }); return; }

  res.json(meal);
});

router.delete("/meals/:id", async (req, res): Promise<void> => {
  const params = DeleteMealParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }

  const [deleted] = await db.delete(mealsTable)
    .where(eq(mealsTable.id, params.data.id))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Meal not found" }); return; }

  res.sendStatus(204);
});

export default router;
