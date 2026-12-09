import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /items"),
  create: pending("POST /items"),
  get: pending("GET /items/:id"),
  update: pending("PATCH /items/:id"),
};
