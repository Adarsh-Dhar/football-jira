import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /assets"),
  create: pending("POST /assets"),
  get: pending("GET /assets/:id"),
  update: pending("PATCH /assets/:id"),
};
