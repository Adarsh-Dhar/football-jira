import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /fixtures"),
  create: pending("POST /fixtures"),
  get: pending("GET /fixtures/:id"),
  update: pending("PATCH /fixtures/:id"),
};
