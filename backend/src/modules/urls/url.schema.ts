import { z } from "zod";
import {
  CUSTOM_ALIAS_REGEX,
  isReservedSlug,
  validateDestinationUrl,
} from "../../utils/urlValidation.js";

const urlField = z
  .string()
  .trim()
  .min(1, "Destination URL is required")
  .superRefine((value, ctx) => {
    const result = validateDestinationUrl(value);
    if (!result.ok) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: result.reason });
    }
  })
  .transform((value) => {
    const result = validateDestinationUrl(value);
    return result.ok ? result.normalizedUrl : value;
  });

const customAliasField = z
  .string()
  .trim()
  .toLowerCase()
  .regex(
    CUSTOM_ALIAS_REGEX,
    "Alias must be 3–32 characters using lowercase letters, numbers, hyphens, or underscores"
  )
  .refine((value) => !isReservedSlug(value), {
    message: "This alias is reserved and cannot be used",
  });

const futureDateField = z
  .string()
  .datetime({ message: "Expiration must be a valid ISO date string" })
  .refine((value) => new Date(value).getTime() > Date.now(), {
    message: "Expiration date must be in the future",
  });

export const createUrlSchema = z.object({
  originalUrl: urlField,
  customAlias: customAliasField.optional(),
  title: z.string().trim().max(200, "Title must be 200 characters or fewer").optional(),
  expiresAt: futureDateField.optional(),
});

export const updateUrlSchema = z
  .object({
    originalUrl: urlField.optional(),
    title: z
      .string()
      .trim()
      .max(200, "Title must be 200 characters or fewer")
      .nullable()
      .optional(),
    isActive: z.boolean().optional(),
    expiresAt: futureDateField.nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const listUrlsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  search: z.string().trim().max(200).optional(),
  status: z.enum(["all", "active", "inactive", "expired"]).default("all"),
  sort: z.enum(["newest", "oldest", "most_clicked"]).default("newest"),
});

export const urlIdParamSchema = z.object({
  id: z.string().uuid("Invalid URL ID"),
});

export const analyticsQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(90).default(14),
});

export type CreateUrlInput = z.infer<typeof createUrlSchema>;
export type UpdateUrlInput = z.infer<typeof updateUrlSchema>;
export type ListUrlsQuery = z.infer<typeof listUrlsQuerySchema>;
export type AnalyticsQuery = z.infer<typeof analyticsQuerySchema>;
