import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /event-reports"),
  create: pending("POST /event-reports"),
  get: pending("GET /event-reports/:id"),
  update: pending("PATCH /event-reports/:id"),
};
