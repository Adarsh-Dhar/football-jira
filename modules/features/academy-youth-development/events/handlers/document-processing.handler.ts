import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface DocumentProcessingEffects {
  processUpload(event: AcademyDomainEvent): Promise<void>;
  requestVerification(event: AcademyDomainEvent): Promise<void>;
}

export function registerDocumentProcessingHandlers(
  registry: EventRegistry,
  effects: DocumentProcessingEffects,
): () => void {
  const removers = [
    registry.register(
      ACADEMY_EVENT_NAMES.documents.uploaded,
      effects.processUpload,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.documents.verificationRequested,
      effects.requestVerification,
    ),
  ];

  return () => removers.forEach((remove) => remove());
}
