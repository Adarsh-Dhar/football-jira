import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /kickoff-changes"),
  create: pending("POST /kickoff-changes"),
  get: pending("GET /kickoff-changes/:id"),
  update: pending("PATCH /kickoff-changes/:id"),
};
