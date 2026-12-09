import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /programmes"),
  create: pending("POST /programmes"),
  get: pending("GET /programmes/:id"),
  update: pending("PATCH /programmes/:id"),
};
