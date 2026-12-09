import type { Request, Response } from "express";

import { HttpError } from "../errors/app-error.ts";
import {
  getAttendanceService,
} from "../services/index.ts";
import type { AttendanceListQuery } from "../services/index.ts";

function context(req: Request): {
  clubId: string;
  actorId?: string;
} {
  if (!req.clubId) {
    throw new HttpError(500, "Club context missing");
  }
  return { clubId: req.clubId, actorId: req.auth?.userId };
}

export const attendanceController = {
  async listAttendance(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAttendanceService();
    const result = await service.list(
      clubId,
      req.query as unknown as AttendanceListQuery,
    );
    res.json(result);
  },

  async recordAttendance(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAttendanceService();
    const records = await service.record(
      clubId,
      actorId,
      req.body,
      req.requestId,
    );
    res.status(201).json({ data: records });
  },

  async updateAttendance(req: Request, res: Response) {
    const { clubId, actorId } = context(req);
    const service = await getAttendanceService();
    const record = await service.update(
      clubId,
      actorId,
      req.params.attendanceId as string,
      req.body,
    );
    res.json({ data: record });
  },

  async getPlayerHistory(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAttendanceService();
    const history = await service.getPlayerHistory(
      clubId,
      req.params.playerId as string,
    );
    res.json({ data: history });
  },

  async getTeamSummary(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAttendanceService();
    const summary = await service.getTeamSummary(
      clubId,
      req.params.teamId as string,
    );
    res.json({ data: summary });
  },

  async getReport(req: Request, res: Response) {
    const { clubId } = context(req);
    const service = await getAttendanceService();
    const report = await service.getReport(clubId, {
      teamId: req.query.teamId as string | undefined,
      from: req.query.from as string | undefined,
      to: req.query.to as string | undefined,
    });
    res.json({ data: report });
  },
};
