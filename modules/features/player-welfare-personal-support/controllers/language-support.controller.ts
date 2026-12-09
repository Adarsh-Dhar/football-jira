import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /language-support"),
  create: pending("POST /language-support"),
  get: pending("GET /language-support/:id"),
  update: pending("PATCH /language-support/:id"),
};
