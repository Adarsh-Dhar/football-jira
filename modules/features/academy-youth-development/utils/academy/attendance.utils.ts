export type AttendanceStatus =
  | "present"
  | "absent"
  | "late"
  | "excused";

export interface AttendanceEntry {
  playerId: string;
  status: AttendanceStatus;
}

export interface AttendanceSummary {
  totalRecords: number;
  present: number;
  late: number;
  absent: number;
  excused: number;
  eligibleSessions: number;
  attended: number;
  attendancePercentage: number;
}

export function calculateAttendanceSummary(
  entries: readonly AttendanceEntry[],
): AttendanceSummary {
  const counts: Record<AttendanceStatus, number> = {
    present: 0,
    late: 0,
    absent: 0,
    excused: 0,
  };

  for (const entry of entries) {
    if (
      !Object.prototype.hasOwnProperty.call(
        counts,
        entry.status,
      )
    ) {
      throw new Error("Invalid attendance status");
    }

    counts[entry.status] += 1;
  }

  const attended = counts.present + counts.late;
  const eligibleSessions =
    entries.length - counts.excused;

  return {
    totalRecords: entries.length,
    ...counts,
    eligibleSessions,
    attended,
    attendancePercentage:
      eligibleSessions === 0
        ? 0
        : Math.round(
            (attended / eligibleSessions) * 1000,
          ) / 10,
  };
}
