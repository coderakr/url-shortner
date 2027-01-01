import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { BadRequestError } from "../utils/errors.js";

type RequestPart = "body" | "query" | "params";

/**
 * Validates `req[part]` against a Zod schema and replaces it with the parsed,
 * coerced output so controllers always work with clean typed data.
 */
export function validate(schema: ZodTypeAny, part: RequestPart = "body") {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[part]);
    if (!result.success) {
      next(
        new BadRequestError(
          "Please check your input fields",
          "VALIDATION_ERROR",
          result.error.flatten().fieldErrors
        )
      );
      return;
    }

    if (part === "query") {
      // Express 5 defines `req.query` as a getter, so assign via Object.defineProperty
      Object.defineProperty(req, "query", {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true,
      });
    } else {
      req[part] = result.data;
    }
    next();
  };
}
