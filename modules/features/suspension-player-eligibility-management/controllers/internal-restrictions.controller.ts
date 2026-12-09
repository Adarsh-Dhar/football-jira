import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /internal-restrictions"),
  create: pending("POST /internal-restrictions"),
  get: pending("GET /internal-restrictions/:id"),
  update: pending("PATCH /internal-restrictions/:id"),
  approve: pending("POST /internal-restrictions/:id/approve"),
  reject: pending("POST /internal-restrictions/:id/reject"),
};
