import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /board-reports"),
  create: pending("POST /board-reports"),
  get: pending("GET /board-reports/:id"),
  update: pending("PATCH /board-reports/:id"),
};
