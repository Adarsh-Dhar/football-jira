import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /brand-partnerships"),
  create: pending("POST /brand-partnerships"),
  get: pending("GET /brand-partnerships/:id"),
  update: pending("PATCH /brand-partnerships/:id"),
};
