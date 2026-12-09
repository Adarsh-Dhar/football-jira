import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /accommodations"),
  create: pending("POST /accommodations"),
  get: pending("GET /accommodations/:id"),
  update: pending("PATCH /accommodations/:id"),
};
