import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /competitions"),
  create: pending("POST /competitions"),
  get: pending("GET /competitions/:id"),
  update: pending("PATCH /competitions/:id"),
};
