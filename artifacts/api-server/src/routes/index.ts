import { Router, type IRouter } from "express";
import adminRouter from "./admin";
import healthRouter from "./health";
import quoteRequestsRouter from "./quote-requests";

const router: IRouter = Router();

router.use(healthRouter);
router.use(quoteRequestsRouter);
router.use(adminRouter);

export default router;
