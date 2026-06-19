import { Router } from "express";
import { authRouter } from "./auth.js";
import { healthRouter } from "./health.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use(healthRouter);
