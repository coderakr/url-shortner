import { Router } from "express";
import { redirectRateLimiter } from "../../middleware/rateLimiter.js";
import { redirectHandler } from "./redirect.controller.js";

export const redirectRouter = Router();

redirectRouter.get("/:shortCode", redirectRateLimiter, redirectHandler);
