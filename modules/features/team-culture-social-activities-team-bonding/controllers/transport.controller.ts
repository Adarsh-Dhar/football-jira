import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /transport"),
  create: pending("POST /transport"),
  get: pending("GET /transport/:id"),
  update: pending("PATCH /transport/:id"),
};
