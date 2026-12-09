import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /decision-rights"),
  create: pending("POST /decision-rights"),
  get: pending("GET /decision-rights/:id"),
  update: pending("PATCH /decision-rights/:id"),
};
