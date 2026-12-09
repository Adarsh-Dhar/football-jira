import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /return-to-training"),
  create: pending("POST /return-to-training"),
  get: pending("GET /return-to-training/:id"),
  update: pending("PATCH /return-to-training/:id"),
};
