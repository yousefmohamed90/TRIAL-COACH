import { Router, type IRouter } from "express";
import { db, clientsTable, subscriptionsTable, checkinsTable, workoutPlansTable, mealPlansTable } from "@workspace/db";
import { eq, and, gte, sql } from "drizzle-orm";

const router: IRouter = Router();

function getCoachId(req: any): number | null {
  return req.session?.userId ?? null;
}

router.get("/dashboard/stats", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const [clients, activeSubs, allSubs, weekCheckins, workoutPlans, mealPlans, recentCheckins] = await Promise.all([
    db.select().from(clientsTable).where(eq(clientsTable.coachId, coachId)),
    db.select().from(subscriptionsTable).where(
      and(eq(subscriptionsTable.coachId, coachId), eq(subscriptionsTable.status, "active"))
    ),
    db.select().from(subscriptionsTable).where(
      and(eq(subscriptionsTable.coachId, coachId), eq(subscriptionsTable.status, "active"))
    ),
    db.select().from(checkinsTable).where(
      and(
        eq(checkinsTable.coachId, coachId),
        gte(checkinsTable.date, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      )
    ),
    db.select().from(workoutPlansTable).where(eq(workoutPlansTable.coachId, coachId)),
    db.select().from(mealPlansTable).where(eq(mealPlansTable.coachId, coachId)),
    db.select().from(checkinsTable).where(eq(checkinsTable.coachId, coachId)),
  ]);

  const monthlyRevenue = activeSubs.reduce((sum, s) => sum + (s.priceMonthly ?? 0), 0);

  const moodScores = recentCheckins.filter(c => c.moodScore != null).map(c => c.moodScore!);
  const avgMood = moodScores.length > 0 ? moodScores.reduce((a, b) => a + b, 0) / moodScores.length : null;

  const mealsFollowed = recentCheckins.filter(c => c.mealsFollowed).length;
  const nutritionRate = recentCheckins.length > 0 ? (mealsFollowed / recentCheckins.length) * 100 : 0;

  res.json({
    totalClients: clients.length,
    activeSubscriptions: activeSubs.length,
    monthlyRevenue,
    checkinsThisWeek: weekCheckins.length,
    workoutPlansCount: workoutPlans.length,
    mealPlansCount: mealPlans.length,
    avgClientMoodScore: avgMood,
    nutritionComplianceRate: Math.round(nutritionRate),
  });
});

router.get("/dashboard/recent-activity", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const [recentCheckins, recentClients, recentSubs] = await Promise.all([
    db.select({ id: checkinsTable.id, clientId: checkinsTable.clientId, date: checkinsTable.createdAt, workoutCompleted: checkinsTable.workoutCompleted })
      .from(checkinsTable)
      .where(eq(checkinsTable.coachId, coachId))
      .orderBy(sql`${checkinsTable.createdAt} DESC`)
      .limit(5),
    db.select({ id: clientsTable.id, name: clientsTable.name, createdAt: clientsTable.createdAt })
      .from(clientsTable)
      .where(eq(clientsTable.coachId, coachId))
      .orderBy(sql`${clientsTable.createdAt} DESC`)
      .limit(3),
    db.select({ id: subscriptionsTable.id, clientId: subscriptionsTable.clientId, plan: subscriptionsTable.plan, createdAt: subscriptionsTable.createdAt })
      .from(subscriptionsTable)
      .where(eq(subscriptionsTable.coachId, coachId))
      .orderBy(sql`${subscriptionsTable.createdAt} DESC`)
      .limit(3),
  ]);

  const clientMap: Record<number, string> = {};
  const allClientIds = [...new Set([
    ...recentCheckins.map(c => c.clientId),
    ...recentSubs.map(s => s.clientId),
  ])];

  if (allClientIds.length > 0) {
    const clients = await db.select({ id: clientsTable.id, name: clientsTable.name })
      .from(clientsTable)
      .where(eq(clientsTable.coachId, coachId));
    for (const c of clients) clientMap[c.id] = c.name;
  }

  const activities = [
    ...recentCheckins.map((c, i) => ({
      id: i + 1,
      type: "checkin",
      description: `Check-in submitted${c.workoutCompleted ? " — workout completed" : ""}`,
      clientName: clientMap[c.clientId] ?? null,
      createdAt: c.date,
    })),
    ...recentClients.map((c, i) => ({
      id: 100 + i,
      type: "client",
      description: `New client added: ${c.name}`,
      clientName: c.name,
      createdAt: c.createdAt,
    })),
    ...recentSubs.map((s, i) => ({
      id: 200 + i,
      type: "subscription",
      description: `Subscription started: ${s.plan}`,
      clientName: clientMap[s.clientId] ?? null,
      createdAt: s.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 10);

  res.json(activities);
});

router.get("/dashboard/weight-progress", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const clientIdRaw = req.query.clientId;
  const clientId = clientIdRaw ? parseInt(String(clientIdRaw), 10) : null;

  let checkins;
  if (clientId && !isNaN(clientId)) {
    checkins = await db.select().from(checkinsTable).where(
      and(eq(checkinsTable.coachId, coachId), eq(checkinsTable.clientId, clientId))
    );
  } else {
    checkins = await db.select().from(checkinsTable).where(eq(checkinsTable.coachId, coachId));
  }

  const withWeight = checkins.filter(c => c.weightKg != null);
  const clients = await db.select({ id: clientsTable.id, name: clientsTable.name }).from(clientsTable).where(eq(clientsTable.coachId, coachId));
  const clientMap: Record<number, string> = {};
  for (const c of clients) clientMap[c.id] = c.name;

  const points = withWeight.map(c => ({
    date: c.date.toISOString().split("T")[0],
    weightKg: c.weightKg!,
    clientName: clientMap[c.clientId] ?? "Unknown",
  })).sort((a, b) => a.date.localeCompare(b.date));

  res.json(points);
});

router.get("/dashboard/nutrition-summary", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const [mealPlans, checkins] = await Promise.all([
    db.select().from(mealPlansTable).where(eq(mealPlansTable.coachId, coachId)),
    db.select().from(checkinsTable).where(eq(checkinsTable.coachId, coachId)),
  ]);

  const plansWithCalories = mealPlans.filter(p => p.targetCalories != null);
  const avgCalories = plansWithCalories.length > 0
    ? plansWithCalories.reduce((sum, p) => sum + p.targetCalories!, 0) / plansWithCalories.length
    : null;

  const plansWithProtein = mealPlans.filter(p => p.targetProteinG != null);
  const avgProtein = plansWithProtein.length > 0
    ? plansWithProtein.reduce((sum, p) => sum + p.targetProteinG!, 0) / plansWithProtein.length
    : null;

  const followed = checkins.filter(c => c.mealsFollowed).length;
  const compliance = checkins.length > 0 ? (followed / checkins.length) * 100 : 0;

  res.json({
    totalMealPlans: mealPlans.length,
    avgCaloriesTarget: avgCalories,
    avgProteinTarget: avgProtein,
    complianceRate: Math.round(compliance),
    topGoals: ["Weight loss", "Muscle gain", "Maintenance"],
  });
});

router.get("/dashboard/checkin-trend", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const checkins = await db.select().from(checkinsTable).where(
    and(eq(checkinsTable.coachId, coachId), gte(checkinsTable.date, thirtyDaysAgo))
  );

  const byDate: Record<string, { count: number; moods: number[]; energies: number[] }> = {};
  for (const c of checkins) {
    const day = c.date.toISOString().split("T")[0];
    if (!byDate[day]) byDate[day] = { count: 0, moods: [], energies: [] };
    byDate[day].count++;
    if (c.moodScore != null) byDate[day].moods.push(c.moodScore);
    if (c.energyLevel != null) byDate[day].energies.push(c.energyLevel);
  }

  const points = Object.entries(byDate).map(([date, data]) => ({
    date,
    count: data.count,
    avgMood: data.moods.length > 0 ? data.moods.reduce((a, b) => a + b, 0) / data.moods.length : null,
    avgEnergy: data.energies.length > 0 ? data.energies.reduce((a, b) => a + b, 0) / data.energies.length : null,
  })).sort((a, b) => a.date.localeCompare(b.date));

  res.json(points);
});

export default router;
