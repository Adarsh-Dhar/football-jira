import type {
  Request,
  Response,
} from "express";

/**
 * Terminal 404 handler for unmatched module routes.
 * Register after all routers, before errorHandler.
 */
export function notFound(
  req: Request,
  res: Response,
): void {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
    code: "not_found",
  });
}
