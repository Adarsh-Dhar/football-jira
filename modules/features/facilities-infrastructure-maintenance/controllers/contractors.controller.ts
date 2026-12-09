import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /contractors"),
  create: pending("POST /contractors"),
  get: pending("GET /contractors/:id"),
  update: pending("PATCH /contractors/:id"),
};
