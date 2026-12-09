import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /shared-documents"),
  create: pending("POST /shared-documents"),
  get: pending("GET /shared-documents/:id"),
  update: pending("PATCH /shared-documents/:id"),
};
