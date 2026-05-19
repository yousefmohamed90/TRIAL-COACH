import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import clientsRouter from "./clients";
import workoutPlansRouter from "./workout-plans";
import mealPlansRouter from "./meal-plans";
import checkinsRouter from "./checkins";
import subscriptionsRouter from "./subscriptions";
import subscriptionRequestsRouter from "./subscription-requests";
import coachPlansRouter from "./coach-plans";
import dashboardRouter from "./dashboard";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(clientsRouter);
router.use(workoutPlansRouter);
router.use(mealPlansRouter);
router.use(checkinsRouter);
router.use(subscriptionsRouter);
router.use(subscriptionRequestsRouter);
router.use(coachPlansRouter);
router.use(dashboardRouter);

export default router;
