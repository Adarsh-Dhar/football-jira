import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /occurrences"),
  create: pending("POST /occurrences"),
  get: pending("GET /occurrences/:id"),
  update: pending("PATCH /occurrences/:id"),
};
