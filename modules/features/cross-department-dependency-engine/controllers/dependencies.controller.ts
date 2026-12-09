import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /dependencies"),
  create: pending("POST /dependencies"),
  get: pending("GET /dependencies/:id"),
  update: pending("PATCH /dependencies/:id"),
  resolve: pending("POST /dependencies/:id/resolve"),
};
