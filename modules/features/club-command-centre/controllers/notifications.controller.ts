import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /notifications"),
  create: pending("POST /notifications"),
  get: pending("GET /notifications/:id"),
  update: pending("PATCH /notifications/:id"),
};
