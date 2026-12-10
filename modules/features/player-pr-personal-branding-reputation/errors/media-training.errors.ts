import { pprError } from "./error-factory.ts";
import { PPR_ERROR_CODES } from "./error-codes.ts";

export function mediaTrainingNotFound(media_trainingId: string) {
  return pprError({
    code: PPR_ERROR_CODES.MEDIA_TRAINING_NOT_FOUND,
    details: { media_trainingId },
  });
}
