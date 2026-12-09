import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /trials"),
  create: pending("POST /trials"),
  get: pending("GET /trials/:id"),
  update: pending("PATCH /trials/:id"),
};
