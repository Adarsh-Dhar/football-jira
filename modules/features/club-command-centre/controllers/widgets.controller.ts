import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /widgets"),
  create: pending("POST /widgets"),
  get: pending("GET /widgets/:id"),
  update: pending("PATCH /widgets/:id"),
};
