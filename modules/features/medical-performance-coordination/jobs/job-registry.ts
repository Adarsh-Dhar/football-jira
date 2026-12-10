import { appointmentJobs } from "./appointments/index.ts";
import { staffRosterJobs } from "./staff-rosters/index.ts";
import { availabilityFeedJobs } from "./availability-feed/index.ts";
import { clearanceRequestJobs } from "./clearance-requests/index.ts";
import { screeningScheduleJobs } from "./screening-schedules/index.ts";
import { matchdayCoverJobs } from "./matchday-cover/index.ts";
import { treatmentRoomJobs } from "./treatment-rooms/index.ts";
import { supplyJobs } from "./supplies/index.ts";
import { systemLinkJobs } from "./system-links/index.ts";
import { coordinationTaskJobs } from "./coordination-tasks/index.ts";
import { maintenanceJobs } from "./maintenance/index.ts";

export const medicalPerformanceJobRegistry = [
  ...appointmentJobs,
  ...staffRosterJobs,
  ...availabilityFeedJobs,
  ...clearanceRequestJobs,
  ...screeningScheduleJobs,
  ...matchdayCoverJobs,
  ...treatmentRoomJobs,
  ...supplyJobs,
  ...systemLinkJobs,
  ...coordinationTaskJobs,
  ...maintenanceJobs,
] as const;

export type MedicalPerformanceJob =
  (typeof medicalPerformanceJobRegistry)[number];

export type MedicalPerformanceJobId = MedicalPerformanceJob["id"];

export type MedicalPerformanceJobTask = MedicalPerformanceJob["task"];

export const MEDICAL_PERFORMANCE_JOB_COUNT =
  medicalPerformanceJobRegistry.length;

const jobIds = new Set<string>();

for (const job of medicalPerformanceJobRegistry) {
  if (jobIds.has(job.id)) {
    throw new Error(
      `Duplicate medical-performance job ID: ${job.id}`,
    );
  }

  jobIds.add(job.id);
}

if (MEDICAL_PERFORMANCE_JOB_COUNT !== 23) {
  throw new Error(
    `Expected 23 medical-performance jobs, found ${MEDICAL_PERFORMANCE_JOB_COUNT}`,
  );
}

export function getMedicalPerformanceJobById(
  id: string,
): MedicalPerformanceJob | undefined {
  return medicalPerformanceJobRegistry.find(
    (job) => job.id === id,
  );
}

export function getMedicalPerformanceJobsByCategory(
  category: MedicalPerformanceJob["category"],
): MedicalPerformanceJob[] {
  return medicalPerformanceJobRegistry.filter(
    (job) => job.category === category,
  );
}

export function getEnabledMedicalPerformanceJobs(): MedicalPerformanceJob[] {
  return medicalPerformanceJobRegistry.filter(
    (job) => job.enabled,
  );
}
