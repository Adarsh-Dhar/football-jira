// club-knowledge-standard-operating-procedures backend module, mounted at /modules/club-knowledge-standard-operating-procedures.
// Scaffold only: handlers return 501 until services are implemented.
import { Router } from "express";
import routes from "./routes/index.ts";
import { errorHandler, notFound } from "./middleware/index.ts";

const router = Router();
router.use(routes);
router.use(notFound);
router.use(errorHandler);

export default router;
