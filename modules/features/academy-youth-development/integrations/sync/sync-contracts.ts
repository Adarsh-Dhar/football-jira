export interface SyncCheckpoint {
  provider: string;
  resource: string;
  cursor?: string;
  lastSyncedAt?: string;
}

export interface SyncCheckpointRepository {
  get(
    provider: string,
    resource: string,
  ): Promise<SyncCheckpoint | null>;

  save(
    checkpoint: SyncCheckpoint,
  ): Promise<void>;
}

export interface SyncResult {
  imported: number;
  updated: number;
  skipped: number;
  nextCursor?: string;
}

export interface SyncAdapter {
  readonly provider: string;
  readonly resource: string;

  sync(
    checkpoint: SyncCheckpoint | null,
  ): Promise<SyncResult>;
}

/**
 * Simple sync orchestrator.
 *
 * Persist checkpoints and schedule retries using
 * your database and jobs/queue infrastructure.
 */
export async function runSync(
  adapter: SyncAdapter,
  repository: SyncCheckpointRepository,
): Promise<SyncResult> {
  const checkpoint = await repository.get(
    adapter.provider,
    adapter.resource,
  );

  const result = await adapter.sync(checkpoint);

  await repository.save({
    provider: adapter.provider,
    resource: adapter.resource,
    cursor:
      result.nextCursor ?? checkpoint?.cursor,
    lastSyncedAt: new Date().toISOString(),
  });

  return result;
}
