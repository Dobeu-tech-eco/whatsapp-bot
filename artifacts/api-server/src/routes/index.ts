import { Router, type IRouter } from "express";
import healthRouter from "./health";
import webhookRouter from "./webhook";
import messagesRouter from "./messages";
import webhookEventsRouter from "./webhookEvents";
import configRouter from "./config";
import rulesRouter from "./rules";

const router: IRouter = Router();

router.use(healthRouter);
router.use(webhookRouter);
router.use(messagesRouter);
router.use(webhookEventsRouter);
router.use(configRouter);
router.use(rulesRouter);

export default router;
