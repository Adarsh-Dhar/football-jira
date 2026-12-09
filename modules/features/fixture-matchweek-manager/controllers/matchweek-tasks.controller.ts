import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /matchweek-tasks"),
  create: pending("POST /matchweek-tasks"),
  get: pending("GET /matchweek-tasks/:id"),
  update: pending("PATCH /matchweek-tasks/:id"),
};
