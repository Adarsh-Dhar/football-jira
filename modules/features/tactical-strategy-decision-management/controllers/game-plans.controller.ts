import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /game-plans"),
  create: pending("POST /game-plans"),
  get: pending("GET /game-plans/:id"),
  update: pending("PATCH /game-plans/:id"),
  approve: pending("POST /game-plans/:id/approve"),
  reject: pending("POST /game-plans/:id/reject"),
};
