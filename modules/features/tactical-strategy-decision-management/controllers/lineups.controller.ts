import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /lineups"),
  create: pending("POST /lineups"),
  get: pending("GET /lineups/:id"),
  update: pending("PATCH /lineups/:id"),
  approve: pending("POST /lineups/:id/approve"),
  reject: pending("POST /lineups/:id/reject"),
};
