import {
  DAY,
  WEEK,
  defineEthicsJob,
} from "../job.types.ts";
export const trainingCoursesJobs = [  defineEthicsJob({
    id: "training-courses.stale-record-review",
    category: "trainingCourses",
    task: "training-courses.stale-record-review",
    description:
      "Open training-courses records untouched for more than 30 days.",
    intervalMs: DAY,
  }),
];
