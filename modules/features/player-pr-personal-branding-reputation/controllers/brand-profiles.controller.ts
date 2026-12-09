import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /brand-profiles"),
  create: pending("POST /brand-profiles"),
  get: pending("GET /brand-profiles/:id"),
  update: pending("PATCH /brand-profiles/:id"),
};
