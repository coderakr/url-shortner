import { Router } from "express";
import { optionalAuth, requireAuth } from "../../middleware/auth.js";
import { apiRateLimiter, shortenRateLimiter } from "../../middleware/rateLimiter.js";
import { validate } from "../../middleware/validate.js";
import {
  createUrlHandler,
  deleteUrlHandler,
  getUrlAnalyticsHandler,
  getUrlHandler,
  listUrlsHandler,
  updateUrlHandler,
} from "./url.controller.js";
import {
  analyticsQuerySchema,
  createUrlSchema,
  listUrlsQuerySchema,
  updateUrlSchema,
  urlIdParamSchema,
} from "./url.schema.js";

export const urlsRouter = Router();

// Public or authenticated link creation (associates link with user if logged in)
urlsRouter.post(
  "/",
  optionalAuth,
  shortenRateLimiter,
  validate(createUrlSchema),
  createUrlHandler
);

// Protected link management endpoints
urlsRouter.use(requireAuth, apiRateLimiter);

urlsRouter.get("/", validate(listUrlsQuerySchema, "query"), listUrlsHandler);
urlsRouter.get("/:id", validate(urlIdParamSchema, "params"), getUrlHandler);
urlsRouter.get(
  "/:id/analytics",
  validate(urlIdParamSchema, "params"),
  validate(analyticsQuerySchema, "query"),
  getUrlAnalyticsHandler
);
urlsRouter.patch(
  "/:id",
  validate(urlIdParamSchema, "params"),
  validate(updateUrlSchema),
  updateUrlHandler
);
urlsRouter.delete("/:id", validate(urlIdParamSchema, "params"), deleteUrlHandler);
