import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import { getFinancialOverviewService } from "../services/index.ts";

export const controller = {
  async overview(req: Request, res: Response) {
    if (!req.clubId) {
      throw new HttpError(500, "Club context missing");
    }
    const service = await getFinancialOverviewService();
    const overview = await service.overview(req.clubId);
    res.json({ data: overview });
  },
};
