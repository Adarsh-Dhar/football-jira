import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /match-officials"),
  create: pending("POST /match-officials"),
  get: pending("GET /match-officials/:id"),
  update: pending("PATCH /match-officials/:id"),
};
