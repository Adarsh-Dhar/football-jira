import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /profiles"),
  create: pending("POST /profiles"),
  get: pending("GET /profiles/:id"),
  update: pending("PATCH /profiles/:id"),
};
