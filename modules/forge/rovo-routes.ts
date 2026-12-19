// The Matchday Operations Rovo agent was removed in the SCOUT DESK
// conversion (Phase 1). This router used to serve its fixture-readiness
// and action-plan reads. The frontend chooses the request path, so
// leaving the old handlers mounted would still let any signed-in member
// reach fixture data through it.
//
// Until the Scout Intelligence endpoints replace it (Phase 10), every
// /forge/rovo/* request is answered with 410 Gone and no data.
import { Router, type Request, type Response } from "express";

const router = Router();

router.use("/rovo", (_req: Request, res: Response) => {
  res.status(410).json({
    error: "gone",
    message:
      "The Matchday Rovo endpoints were removed. Scout Intelligence replaces them.",
  });
});

export default router;
