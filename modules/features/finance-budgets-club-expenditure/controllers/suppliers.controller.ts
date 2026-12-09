import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /suppliers"),
  create: pending("POST /suppliers"),
  get: pending("GET /suppliers/:id"),
  update: pending("PATCH /suppliers/:id"),
};
