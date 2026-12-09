// events routes - academy-youth-development module.
//
// PLANNED ENDPOINTS (mounted under /modules/academy-youth-development):
//   GET    /events
//   POST   /events
//   GET    /events/:eventId
//   PATCH  /events/:eventId
//   DELETE /events/:eventId
//   GET    /events/:eventId/participants
//   POST   /events/:eventId/participants
//
// Implementation note: routes stay thin - authenticate/authorize/validate in
// middleware, delegate to controllers, keep business logic in services.
import { Router } from "express";

const router = Router();

export default router;
