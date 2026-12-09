import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /match-summaries"),
  create: pending("POST /match-summaries"),
  get: pending("GET /match-summaries/:id"),
  update: pending("PATCH /match-summaries/:id"),
};
