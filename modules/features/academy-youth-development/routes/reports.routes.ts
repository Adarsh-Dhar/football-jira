// reports routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /reports/overview
//   GET    /reports/players
//   GET    /reports/teams
//   GET    /reports/attendance
//   GET    /reports/development
//   GET    /reports/registrations
//   GET    /reports/trials
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
