import { EventRegistry } from "../event-registry.ts";
import { ACADEMY_EVENT_NAMES } from "../event-names.ts";
import type { AcademyDomainEvent } from "../event.types.ts";

export interface PlayerLifecycleEffects {
  onPlayerCreated(event: AcademyDomainEvent): Promise<void>;
  onPlayerStatusChanged(event: AcademyDomainEvent): Promise<void>;
  onPlayerArchived(event: AcademyDomainEvent): Promise<void>;
}

export function registerPlayerLifecycleHandlers(
  registry: EventRegistry,
  effects: PlayerLifecycleEffects,
): () => void {
  const removers = [
    registry.register(
      ACADEMY_EVENT_NAMES.players.created,
      effects.onPlayerCreated,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.players.statusChanged,
      effects.onPlayerStatusChanged,
    ),
    registry.register(
      ACADEMY_EVENT_NAMES.players.archived,
      effects.onPlayerArchived,
    ),
  ];

  return () => removers.forEach((remove) => remove());
}
