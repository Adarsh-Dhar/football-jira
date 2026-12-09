import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /formations"),
  create: pending("POST /formations"),
  get: pending("GET /formations/:id"),
  update: pending("PATCH /formations/:id"),
};
