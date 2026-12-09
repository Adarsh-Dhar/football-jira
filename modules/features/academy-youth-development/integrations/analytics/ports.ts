import {
  ContractOnlyProvider,
} from "../common/provider-port.ts";

export interface AnalyticsEvent {
  eventName: string;
  occurredAt: string;
  correlationId?: string;

  properties: Record<
    string,
    string | number | boolean | null
  >;
}

export interface AnalyticsSinkPort {
  publish(
    events: AnalyticsEvent[],
  ): Promise<void>;
}

export interface AiSummaryProviderPort {
  summarize(input: {
    text: string;
    instruction: string;
  }): Promise<{
    summary: string;
  }>;
}

export class UnconfiguredAnalyticsSink
  extends ContractOnlyProvider
  implements AnalyticsSinkPort
{
  readonly provider = "analytics-warehouse";

  async publish(): Promise<void> {
    throw new Error(
      "Select a warehouse/BI product and define its ingestion contract",
    );
  }
}

export class UnconfiguredAiSummaryProvider
  extends ContractOnlyProvider
  implements AiSummaryProviderPort
{
  readonly provider = "ai-provider";

  async summarize(): Promise<{
    summary: string;
  }> {
    throw new Error(
      "Select an approved AI provider, data-processing terms and permitted use cases",
    );
  }
}
