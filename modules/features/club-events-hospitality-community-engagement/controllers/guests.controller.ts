import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /guests"),
  create: pending("POST /guests"),
  get: pending("GET /guests/:id"),
  update: pending("PATCH /guests/:id"),
};
