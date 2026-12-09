import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /event-types"),
  create: pending("POST /event-types"),
  get: pending("GET /event-types/:id"),
  update: pending("PATCH /event-types/:id"),
};
