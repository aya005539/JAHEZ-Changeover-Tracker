import { Router, type IRouter } from "express";
import healthRouter from "./health";
import reportsRouter from "./reports";
import authRouter from "./auth";
import factoryRouter from "./factory";
import broadcastsRouter from "./broadcasts";
import insightsRouter from "./insights";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(factoryRouter);
router.use(broadcastsRouter);
router.use(insightsRouter);
router.use(reportsRouter);

export default router;
