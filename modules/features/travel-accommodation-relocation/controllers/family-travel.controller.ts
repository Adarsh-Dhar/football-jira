import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /family-travel"),
  create: pending("POST /family-travel"),
  get: pending("GET /family-travel/:id"),
  update: pending("PATCH /family-travel/:id"),
};
