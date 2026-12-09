import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /members"),
  create: pending("POST /members"),
  get: pending("GET /members/:id"),
  update: pending("PATCH /members/:id"),
};
