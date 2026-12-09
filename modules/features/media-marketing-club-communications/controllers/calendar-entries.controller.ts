import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /calendar-entries"),
  create: pending("POST /calendar-entries"),
  get: pending("GET /calendar-entries/:id"),
  update: pending("PATCH /calendar-entries/:id"),
};
