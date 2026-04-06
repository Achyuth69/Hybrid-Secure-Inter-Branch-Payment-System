import { Router, type IRouter } from "express";
import healthRouter from "./health.js";
import authRouter from "./auth.js";
import paymentsRouter from "./payments.js";
import transactionsRouter from "./transactions.js";
import blockchainRouter from "./blockchain.js";
import securityRouter from "./security.js";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(paymentsRouter);
router.use(transactionsRouter);
router.use(blockchainRouter);
router.use(securityRouter);

export default router;
