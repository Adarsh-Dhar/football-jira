import { hrError } from "./error-factory.ts";
import { HR_ERROR_CODES } from "./error-codes.ts";

export function trainingRecordsNotFound(training_recordsId: string) {
  return hrError({
    code: HR_ERROR_CODES.TRAINING_RECORDS_NOT_FOUND,
    details: { training_recordsId },
  });
}
