import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /emergency-contacts"),
  create: pending("POST /emergency-contacts"),
  get: pending("GET /emergency-contacts/:id"),
  update: pending("PATCH /emergency-contacts/:id"),
};
