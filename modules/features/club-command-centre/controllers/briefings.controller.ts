import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /briefings"),
  create: pending("POST /briefings"),
  get: pending("GET /briefings/:id"),
  update: pending("PATCH /briefings/:id"),
};
