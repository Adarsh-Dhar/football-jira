import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /contract-discussions"),
  create: pending("POST /contract-discussions"),
  get: pending("GET /contract-discussions/:id"),
  update: pending("PATCH /contract-discussions/:id"),
};
