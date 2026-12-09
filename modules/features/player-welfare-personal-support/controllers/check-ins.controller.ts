import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /check-ins"),
  create: pending("POST /check-ins"),
  get: pending("GET /check-ins/:id"),
  update: pending("PATCH /check-ins/:id"),
};
