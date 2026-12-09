import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /reputation-incidents"),
  create: pending("POST /reputation-incidents"),
  get: pending("GET /reputation-incidents/:id"),
  update: pending("PATCH /reputation-incidents/:id"),
};
