import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /due-diligence"),
  create: pending("POST /due-diligence"),
  get: pending("GET /due-diligence/:id"),
  update: pending("PATCH /due-diligence/:id"),
};
