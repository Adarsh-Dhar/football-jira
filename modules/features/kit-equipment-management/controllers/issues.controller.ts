import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /issues"),
  create: pending("POST /issues"),
  get: pending("GET /issues/:id"),
  update: pending("PATCH /issues/:id"),
};
