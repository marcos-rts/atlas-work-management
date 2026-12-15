import { Router } from "express";
import { activitiesRouter } from "./activities.js";
import { authRouter } from "./auth.js";
import { dashboardRouter } from "./dashboard.js";
import { healthRouter } from "./health.js";
import { projectsRouter } from "./projects.js";
import { requestersRouter } from "./requesters.js";
import { goalsRouter } from "./goals.js";
import { catalogsRouter } from "./catalogs.js";
import { setupRouter } from "./setup.js";
import { githubRouter, personalRouter } from "./personal.js";

export const apiRouter = Router();

apiRouter.use("/auth", authRouter);
apiRouter.use("/setup", setupRouter);
apiRouter.use("/projects", projectsRouter);
apiRouter.use("/requesters", requestersRouter);
apiRouter.use("/activities", activitiesRouter);
apiRouter.use("/goals", goalsRouter);
apiRouter.use("/catalogs", catalogsRouter);
apiRouter.use("/dashboard", dashboardRouter);
apiRouter.use("/personal", personalRouter);
apiRouter.use("/github", githubRouter);
apiRouter.use(healthRouter);
