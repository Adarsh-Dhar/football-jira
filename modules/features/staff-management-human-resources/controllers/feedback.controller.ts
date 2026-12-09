import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /feedback"),
  create: pending("POST /feedback"),
  get: pending("GET /feedback/:id"),
  update: pending("PATCH /feedback/:id"),
};
