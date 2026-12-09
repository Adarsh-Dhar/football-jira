import { Router } from "express";

// Register this module's route files here, for example:
//   import playersRoutes from "./players.routes.ts";
//   router.use("/players", playersRoutes);
//
// Route handlers must stay thin: authenticate/authorize/validate in
// middleware, delegate to controllers, and keep business logic in services.
const router = Router();

export default router;
