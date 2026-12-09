/**
 * Rovo is represented as a port here.
 *
 * Do not invent a Rovo REST URL. Implement this through
 * the supported Atlassian Forge/Rovo capability available
 * to your deployed app and its granted permissions.
 */

export interface RovoSearchRequest {
  query: string;
  context?: Record<string, unknown>;
}

export interface RovoSearchResult {
  id: string;
  title: string;
  url?: string;
  snippet?: string;
  source?: string;
}

export interface RovoAssistantPort {
  search(
    request: RovoSearchRequest,
  ): Promise<RovoSearchResult[]>;

  answer(
    request: RovoSearchRequest,
  ): Promise<{
    answer: string;
    citations: RovoSearchResult[];
  }>;
}
