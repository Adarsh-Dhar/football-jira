import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /injuries"),
  create: pending("POST /injuries"),
  get: pending("GET /injuries/:id"),
  update: pending("PATCH /injuries/:id"),
};
