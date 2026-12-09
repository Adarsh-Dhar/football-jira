import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /departments"),
  create: pending("POST /departments"),
  get: pending("GET /departments/:id"),
  update: pending("PATCH /departments/:id"),
};
