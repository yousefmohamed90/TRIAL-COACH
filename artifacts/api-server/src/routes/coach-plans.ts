import { Router, type IRouter } from "express";
import { db, coachPlansTable, usersTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

function getCoachId(req: any): number | null {
  return req.session?.userId ?? null;
}

// --- Public: get plans for a coach ---
router.get("/public/plans", async (req, res): Promise<void> => {
  const coachId = parseInt(String(req.query.coachId ?? "1"), 10);
  const plans = await db.select()
    .from(coachPlansTable)
    .where(and(eq(coachPlansTable.coachId, coachId), eq(coachPlansTable.isActive, true)));
  res.json(plans);
});

// --- Coach: list own plans ---
router.get("/plans", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const plans = await db.select().from(coachPlansTable).where(eq(coachPlansTable.coachId, coachId));
  res.json(plans);
});

// --- Coach: create plan ---
router.post("/plans", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const { name, description, durationMonths, price, currency, polarProductId } = req.body ?? {};
  if (!name || typeof name !== "string") { res.status(400).json({ error: "Name required" }); return; }
  const dur = parseInt(durationMonths, 10);
  if (isNaN(dur) || dur < 1) { res.status(400).json({ error: "Duration required" }); return; }
  const pr = parseFloat(price);
  if (isNaN(pr) || pr < 0) { res.status(400).json({ error: "Price required" }); return; }
  const [plan] = await db.insert(coachPlansTable).values({
    coachId,
    name: name.trim(),
    description: description ?? null,
    durationMonths: dur,
    price: pr,
    currency: currency ?? "USD",
    polarProductId: polarProductId ?? null,
    isActive: true,
  }).returning();
  res.status(201).json(plan);
});

// --- Coach: update plan ---
router.patch("/plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const { name, description, durationMonths, price, currency, polarProductId, isActive } = req.body ?? {};
  const update: Record<string, unknown> = {};
  if (name !== undefined) update.name = name;
  if (description !== undefined) update.description = description;
  if (durationMonths !== undefined) update.durationMonths = parseInt(durationMonths, 10);
  if (price !== undefined) update.price = parseFloat(price);
  if (currency !== undefined) update.currency = currency;
  if (polarProductId !== undefined) update.polarProductId = polarProductId || null;
  if (isActive !== undefined) update.isActive = Boolean(isActive);
  const [updated] = await db.update(coachPlansTable)
    .set(update)
    .where(and(eq(coachPlansTable.id, id), eq(coachPlansTable.coachId, coachId)))
    .returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  res.json(updated);
});

// --- Coach: delete plan ---
router.delete("/plans/:id", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) { res.status(400).json({ error: "Invalid id" }); return; }
  const [deleted] = await db.delete(coachPlansTable)
    .where(and(eq(coachPlansTable.id, id), eq(coachPlansTable.coachId, coachId)))
    .returning();
  if (!deleted) { res.status(404).json({ error: "Not found" }); return; }
  res.sendStatus(204);
});

// --- Coach: update settings (domain + polar key) ---
router.patch("/settings/profile", async (req, res): Promise<void> => {
  const coachId = getCoachId(req);
  if (!coachId) { res.status(401).json({ error: "Not authenticated" }); return; }
  const { customDomain, polarApiKey } = req.body ?? {};
  const update: Record<string, unknown> = {};
  if (customDomain !== undefined) update.customDomain = customDomain || null;
  if (polarApiKey !== undefined) update.polarApiKey = polarApiKey || null;
  const [updated] = await db.update(usersTable).set(update).where(eq(usersTable.id, coachId)).returning();
  if (!updated) { res.status(404).json({ error: "Not found" }); return; }
  // Never return polarApiKey value - mask it
  const { polarApiKey: _hidden, passwordHash: _pw, ...safe } = updated;
  res.json({ ...safe, hasPolarKey: !!_hidden });
});

// --- Public: create Polar checkout ---
router.post("/public/polar-checkout", async (req, res): Promise<void> => {
  const { planId, coachId: rawCoachId, successUrl, customerEmail } = req.body ?? {};
  const coachId = parseInt(String(rawCoachId ?? "1"), 10);

  const [coach] = await db.select().from(usersTable).where(eq(usersTable.id, coachId));
  if (!coach?.polarApiKey) {
    res.status(400).json({ error: "Coach has not configured Polar payments" });
    return;
  }

  const [plan] = await db.select().from(coachPlansTable)
    .where(and(eq(coachPlansTable.id, parseInt(planId, 10)), eq(coachPlansTable.coachId, coachId)));
  if (!plan?.polarProductId) {
    res.status(400).json({ error: "Plan is not linked to a Polar product" });
    return;
  }

  try {
    const polarRes = await fetch("https://api.polar.sh/v1/checkouts", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${coach.polarApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        product_id: plan.polarProductId,
        success_url: successUrl ?? `${req.headers.origin}/subscribe?success=1`,
        customer_email: customerEmail ?? undefined,
      }),
    });
    if (!polarRes.ok) {
      const err = await polarRes.text();
      res.status(502).json({ error: "Polar API error", details: err });
      return;
    }
    const checkout = await polarRes.json() as { url: string };
    res.json({ checkoutUrl: checkout.url });
  } catch (e: any) {
    res.status(500).json({ error: e.message });
  }
});

export default router;
