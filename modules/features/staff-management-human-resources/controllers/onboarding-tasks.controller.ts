import { pending } from "./pending.ts";

export const controller = {
  list: pending("GET /onboarding-tasks"),
  create: pending("POST /onboarding-tasks"),
  get: pending("GET /onboarding-tasks/:id"),
  update: pending("PATCH /onboarding-tasks/:id"),
};
