import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /escalations"),
  create: pending("POST /escalations"),
  get: pending("GET /escalations/:id"),
  update: pending("PATCH /escalations/:id"),
  resolve: pending("POST /escalations/:id/resolve"),
};
