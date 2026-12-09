import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /grievances"),
  create: pending("POST /grievances"),
  get: pending("GET /grievances/:id"),
  update: pending("PATCH /grievances/:id"),
};
