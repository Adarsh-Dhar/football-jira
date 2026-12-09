import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /stock-items"),
  create: pending("POST /stock-items"),
  get: pending("GET /stock-items/:id"),
  update: pending("PATCH /stock-items/:id"),
};
