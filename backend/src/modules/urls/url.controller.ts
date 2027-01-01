import type { Request, Response } from "express";
import type {
  AnalyticsQuery,
  CreateUrlInput,
  ListUrlsQuery,
  UpdateUrlInput,
} from "./url.schema.js";
import {
  createShortUrl,
  deleteUserUrl,
  getUrlAnalytics,
  getUserUrlById,
  listUserUrls,
  updateUserUrl,
} from "./url.service.js";

export async function createUrlHandler(req: Request, res: Response): Promise<void> {
  const input = req.body as CreateUrlInput;
  const created = await createShortUrl(input, req.user?.id ?? null);
  res.status(201).json({ data: created });
}

export async function listUrlsHandler(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as ListUrlsQuery;
  const result = await listUserUrls(req.user!.id, query);
  res.status(200).json(result);
}

export async function getUrlHandler(req: Request, res: Response): Promise<void> {
  const url = await getUserUrlById(req.user!.id, req.params.id as string);
  res.status(200).json({ data: url });
}

export async function updateUrlHandler(req: Request, res: Response): Promise<void> {
  const input = req.body as UpdateUrlInput;
  const updated = await updateUserUrl(req.user!.id, req.params.id as string, input);
  res.status(200).json({ data: updated });
}

export async function deleteUrlHandler(req: Request, res: Response): Promise<void> {
  await deleteUserUrl(req.user!.id, req.params.id as string);
  res.status(204).send();
}

export async function getUrlAnalyticsHandler(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as AnalyticsQuery;
  const analytics = await getUrlAnalytics(
    req.user!.id,
    req.params.id as string,
    query
  );
  res.status(200).json({ data: analytics });
}
