import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /templates"),
  create: pending("POST /templates"),
  get: pending("GET /templates/:id"),
  update: pending("PATCH /templates/:id"),
};
