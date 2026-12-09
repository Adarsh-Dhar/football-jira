import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getReportService,
  REPORT_TYPES,
  type ReportQuery,
  type ReportType,
} from "../services/index.ts";

function context(req: Request): { clubId: string } {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId };
}

async function respond(
  req: Request,
  res: Response,
  type: ReportType,
) {
  const { clubId } = context(req);
  const service = await getReportService();
  const query = req.query as unknown as ReportQuery;

  const result = await service.generate(clubId, type, query);

  if (query.format === "csv") {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="academy-${type}-report.csv"`,
    );
    res.send(service.toCsvPayload(result));
    return;
  }

  res.json({ data: result });
}

const reportsController = {
  async getOverview(req: Request, res: Response) {
    await respond(req, res, "overview");
  },

  async getPlayerReport(req: Request, res: Response) {
    await respond(req, res, "players");
  },

  async getTeamReport(req: Request, res: Response) {
    await respond(req, res, "teams");
  },

  async getAttendanceReport(req: Request, res: Response) {
    await respond(req, res, "attendance");
  },

  async getDevelopmentReport(req: Request, res: Response) {
    await respond(req, res, "development");
  },

  async getAssessmentReport(req: Request, res: Response) {
    await respond(req, res, "assessments");
  },

  async getTrialReport(req: Request, res: Response) {
    await respond(req, res, "trials");
  },

  async getRegistrationReport(req: Request, res: Response) {
    await respond(req, res, "registrations");
  },

  async getCoachReport(req: Request, res: Response) {
    await respond(req, res, "coaches");
  },

  async getProgressionReport(req: Request, res: Response) {
    await respond(req, res, "progression");
  },
};

export { reportsController, REPORT_TYPES };
export default reportsController;
