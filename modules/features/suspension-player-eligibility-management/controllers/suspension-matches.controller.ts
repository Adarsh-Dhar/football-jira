import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /suspension-matches"),
  create: pending("POST /suspension-matches"),
  get: pending("GET /suspension-matches/:id"),
  update: pending("PATCH /suspension-matches/:id"),
};
