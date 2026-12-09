import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /career-development"),
  create: pending("POST /career-development"),
  get: pending("GET /career-development/:id"),
  update: pending("PATCH /career-development/:id"),
};
