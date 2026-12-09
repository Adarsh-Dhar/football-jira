import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /trips"),
  create: pending("POST /trips"),
  get: pending("GET /trips/:id"),
  update: pending("PATCH /trips/:id"),
};
