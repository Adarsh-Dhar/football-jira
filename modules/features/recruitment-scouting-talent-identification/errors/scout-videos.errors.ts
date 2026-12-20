import { recruitError } from "./error-factory.ts";
import { RECRUIT_ERROR_CODES } from "./error-codes.ts";

export function scoutVideosNotFound(videoId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SCOUT_VIDEOS_NOT_FOUND,
    details: { videoId },
  });
}

export function scoutObservationsNotFound(observationId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.SCOUT_OBSERVATIONS_NOT_FOUND,
    details: { observationId },
  });
}

export function externalPlayersNotFound(providerPlayerId: string) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.EXTERNAL_PLAYERS_NOT_FOUND,
    details: { providerPlayerId },
  });
}

export function externalPlayersProviderUnavailable(
  provider: string,
  details?: Record<string, unknown>,
) {
  return recruitError({
    code: RECRUIT_ERROR_CODES.EXTERNAL_PLAYERS_PROVIDER_UNAVAILABLE,
    details: { provider, ...details },
  });
}
