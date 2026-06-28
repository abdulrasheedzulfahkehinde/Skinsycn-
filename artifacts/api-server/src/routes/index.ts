import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import productsRouter from "./products";
import challengesRouter from "./challenges";
import userChallengesRouter from "./userChallenges";
import ordersRouter from "./orders";
import storeLocationsRouter from "./storeLocations";
import dashboardRouter from "./dashboard";
import adminRouter from "./admin";
import paymentRouter from "./payment";
import assessmentRouter from "./assessment";
import storageRouter from "./storage";
import brandRouter from "./brand";
import openaiChatRouter from "./openai/chat.js";
import notificationsRouter from "./notifications";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(productsRouter);
router.use(challengesRouter);
router.use(userChallengesRouter);
router.use(ordersRouter);
router.use(storeLocationsRouter);
router.use(dashboardRouter);
router.use(adminRouter);
router.use(paymentRouter);
router.use(assessmentRouter);
router.use(storageRouter);
router.use(brandRouter);
router.use(openaiChatRouter);
router.use(notificationsRouter);

export default router;
