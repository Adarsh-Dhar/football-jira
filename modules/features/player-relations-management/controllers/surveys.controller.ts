import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /surveys"),
  create: pending("POST /surveys"),
  get: pending("GET /surveys/:id"),
  update: pending("PATCH /surveys/:id"),
};
