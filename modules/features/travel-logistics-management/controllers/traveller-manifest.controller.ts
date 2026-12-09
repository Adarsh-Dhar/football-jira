import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /traveller-manifest"),
  create: pending("POST /traveller-manifest"),
  get: pending("GET /traveller-manifest/:id"),
  update: pending("PATCH /traveller-manifest/:id"),
};
