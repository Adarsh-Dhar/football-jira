import {
  IntegrationError,
  IntegrationNotConfiguredError,
} from "../common/errors.ts";

import {
  requestJson,
} from "../common/http-client.ts";

import { optionalEnv } from "../common/env.ts";

import {
  ContractOnlyProvider,
  type HealthCheckResult,
} from "../common/provider-port.ts";

import type {
  AthleteMetric,
  WearableProviderPort,
} from "./ports.ts";

const DEFAULT_API_BASE_URL =
  "https://www.polaraccesslink.com/v3";

const DEFAULT_AUTHORIZE_URL =
  "https://flow.polar.com/oauth2/authorization";

const DEFAULT_TOKEN_URL =
  "https://polarremote.com/v2/oauth2/token";

export interface PolarTokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  x_user_id?: number;
}

export interface PolarUser {
  "polar-user-id": number;
  "member-id": string;
  "registration-date"?: string;
  "first-name"?: string;
  "last-name"?: string;
}

export interface PolarHeartRate {
  average?: number;
  maximum?: number;
}

export interface PolarHeartRateZone {
  index: number;
  "lower-limit"?: number;
  "upper-limit"?: number;
  "in-zone"?: string;
}

export interface PolarExercise {
  id: string;
  upload_time?: string;
  polar_user?: string;
  device?: string;
  start_time?: string;
  duration?: string;
  calories?: number;
  distance?: number;
  heart_rate?: PolarHeartRate;
  sport?: string;
  "heart_rate_zones"?: PolarHeartRateZone[];
}

function parseIsoDuration(duration: string): number | undefined {
  const match = /^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/.exec(
    duration,
  );

  if (!match) {
    return undefined;
  }

  const [, days, hours, minutes, seconds] = match;

  return (
    Number(days ?? 0) * 86_400 +
    Number(hours ?? 0) * 3_600 +
    Number(minutes ?? 0) * 60 +
    Number(seconds ?? 0)
  );
}

function polarUserId(exercise: PolarExercise): string {
  const polarUser = exercise.polar_user;

  if (polarUser) {
    const id = polarUser.split("/").filter(Boolean).pop();

    if (id) {
      return id;
    }
  }

  return "";
}

function exerciseToMetrics(
  exercise: PolarExercise,
  fallbackAthleteId = "",
): AthleteMetric[] {
  const athleteId =
    polarUserId(exercise) || fallbackAthleteId;
  const measuredAt = exercise.start_time ?? "";
  const sessionId = exercise.id;

  const metrics: AthleteMetric[] = [];

  const push = (
    metric: string,
    value: number | undefined,
    unit: string,
  ) => {
    if (typeof value === "number" && Number.isFinite(value)) {
      metrics.push({
        externalAthleteId: athleteId,
        metric,
        value,
        unit,
        measuredAt,
        sessionExternalId: sessionId,
      });
    }
  };

  push("distance", exercise.distance, "m");
  push("calories", exercise.calories, "kcal");
  push(
    "duration",
    exercise.duration
      ? parseIsoDuration(exercise.duration)
      : undefined,
    "s",
  );
  push("avg_heart_rate", exercise.heart_rate?.average, "bpm");
  push("max_heart_rate", exercise.heart_rate?.maximum, "bpm");

  for (const zone of exercise.heart_rate_zones ?? []) {
    push(
      `hr_zone_${zone.index}_time`,
      zone["in-zone"]
        ? parseIsoDuration(zone["in-zone"])
        : undefined,
      "s",
    );
  }

  return metrics;
}

export class PolarAccessLinkClient {
  private readonly apiBaseUrl: string;

  constructor(
    private readonly config: {
      clientId: string;
      clientSecret: string;
      redirectUrl?: string;
      apiBaseUrl?: string;
      authorizeUrl?: string;
      tokenUrl?: string;
    },
  ) {
    const missing = ["clientId", "clientSecret"].filter(
      (key) =>
        !config[key as keyof typeof config],
    );

    if (missing.length) {
      throw new IntegrationNotConfiguredError(
        "Polar AccessLink",
        missing,
      );
    }

    this.apiBaseUrl = (
      config.apiBaseUrl ?? DEFAULT_API_BASE_URL
    ).replace(/\/$/, "");
  }

  private get authorizeUrl(): string {
    return this.config.authorizeUrl ?? DEFAULT_AUTHORIZE_URL;
  }

  private get tokenUrl(): string {
    return this.config.tokenUrl ?? DEFAULT_TOKEN_URL;
  }

  private basicAuthHeader(): string {
    return `Basic ${Buffer.from(
      `${this.config.clientId}:${this.config.clientSecret}`,
    ).toString("base64")}`;
  }

  authorizationUrl(input: {
    state?: string;
    scope?: string;
  } = {}): string {
    const url = new URL(this.authorizeUrl);

    url.searchParams.set("response_type", "code");
    url.searchParams.set("client_id", this.config.clientId);

    if (this.config.redirectUrl) {
      url.searchParams.set(
        "redirect_uri",
        this.config.redirectUrl,
      );
    }

    if (input.scope) {
      url.searchParams.set("scope", input.scope);
    }

    if (input.state) {
      url.searchParams.set("state", input.state);
    }

    return url.toString();
  }

  private tokenRequest(
    params: Record<string, string>,
  ): Promise<PolarTokenResponse> {
    const body = new URLSearchParams(params);

    return requestJson<PolarTokenResponse>(
      this.tokenUrl,
      {
        method: "POST",
        headers: {
          authorization: this.basicAuthHeader(),
          "content-type":
            "application/x-www-form-urlencoded",
          accept: "application/json",
        },
        body: body.toString(),
      },
      {
        provider: "Polar OAuth",
        retries: 0,
      },
    );
  }

  exchangeCode(code: string): Promise<PolarTokenResponse> {
    const params: Record<string, string> = {
      grant_type: "authorization_code",
      code,
    };

    if (this.config.redirectUrl) {
      params.redirect_uri = this.config.redirectUrl;
    }

    return this.tokenRequest(params);
  }

  refreshAccessToken(
    refreshToken: string,
  ): Promise<PolarTokenResponse> {
    return this.tokenRequest({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
    });
  }

  private userHeaders(accessToken: string) {
    return {
      authorization: `Bearer ${accessToken}`,
      accept: "application/json",
    };
  }

  registerUser(
    accessToken: string,
    memberId: string,
  ): Promise<PolarUser> {
    return requestJson<PolarUser>(
      `${this.apiBaseUrl}/users`,
      {
        method: "POST",
        headers: {
          ...this.userHeaders(accessToken),
          "content-type": "application/json",
        },
        body: JSON.stringify({
          "member-id": memberId,
        }),
      },
      {
        provider: "Polar AccessLink",
      },
    );
  }

  listExercises(accessToken: string): Promise<PolarExercise[]> {
    return requestJson<PolarExercise[]>(
      `${this.apiBaseUrl}/exercises`,
      {
        headers: this.userHeaders(accessToken),
      },
      {
        provider: "Polar AccessLink",
      },
    );
  }

  getExercise(
    accessToken: string,
    exerciseId: string,
    options: {
      samples?: boolean;
      zones?: boolean;
      route?: boolean;
    } = {},
  ): Promise<PolarExercise> {
    const url = new URL(
      `${this.apiBaseUrl}/exercises/${encodeURIComponent(exerciseId)}`,
    );

    if (options.samples) {
      url.searchParams.set("samples", "true");
    }

    if (options.zones) {
      url.searchParams.set("zones", "true");
    }

    if (options.route) {
      url.searchParams.set("route", "true");
    }

    return requestJson<PolarExercise>(
      url,
      {
        headers: this.userHeaders(accessToken),
      },
      {
        provider: "Polar AccessLink",
      },
    );
  }

  notifications(): Promise<unknown> {
    return requestJson<unknown>(
      `${this.apiBaseUrl}/notifications`,
      {
        headers: {
          authorization: this.basicAuthHeader(),
          accept: "application/json",
        },
      },
      {
        provider: "Polar AccessLink",
      },
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();

    try {
      await this.notifications();

      return {
        provider: "polar-accesslink",
        configured: true,
        healthy: true,
        checkedAt,
      };
    } catch (error) {
      return {
        provider: "polar-accesslink",
        configured: true,
        healthy: false,
        message:
          error instanceof Error ? error.message : String(error),
        checkedAt,
      };
    }
  }
}

export class PolarWearableProvider
  extends ContractOnlyProvider
  implements WearableProviderPort
{
  readonly provider = "polar";

  private readonly clientId?: string;
  private readonly clientSecret?: string;
  private readonly redirectUrl?: string;
  private readonly accessToken?: string;
  private readonly apiBaseUrl?: string;
  private readonly authorizeUrl?: string;
  private readonly tokenUrl?: string;

  private clientInstance?: PolarAccessLinkClient;

  constructor() {
    super();

    this.clientId = optionalEnv("POLAR_CLIENT_ID");
    this.clientSecret = optionalEnv("POLAR_CLIENT_SECRET");
    this.redirectUrl = optionalEnv("POLAR_REDIRECT_URL");
    this.accessToken = optionalEnv("POLAR_ACCESS_TOKEN");
    this.apiBaseUrl = optionalEnv("POLAR_API_BASE_URL");
    this.authorizeUrl = optionalEnv("POLAR_AUTHORIZE_URL");
    this.tokenUrl = optionalEnv("POLAR_TOKEN_URL");
  }

  private get configured(): boolean {
    return Boolean(
      this.clientId &&
        this.clientSecret &&
        this.redirectUrl,
    );
  }

  private get client(): PolarAccessLinkClient {
    if (!this.clientInstance) {
      if (!this.configured) {
        throw new IntegrationError({
          provider: this.provider,
          message:
            "Polar AccessLink is not configured. Set POLAR_CLIENT_ID, POLAR_CLIENT_SECRET and POLAR_REDIRECT_URL.",
        });
      }

      this.clientInstance = new PolarAccessLinkClient({
        clientId: this.clientId!,
        clientSecret: this.clientSecret!,
        redirectUrl: this.redirectUrl,
        apiBaseUrl: this.apiBaseUrl,
        authorizeUrl: this.authorizeUrl,
        tokenUrl: this.tokenUrl,
      });
    }

    return this.clientInstance;
  }

  private requireAccessToken(): string {
    if (!this.accessToken) {
      throw new IntegrationError({
        provider: this.provider,
        message:
          "No Polar user access token. Complete the OAuth flow (client.authorizationUrl -> exchangeCode -> registerUser) and set POLAR_ACCESS_TOKEN for the linked athlete.",
      });
    }

    return this.accessToken;
  }

  async getSessionMetrics(
    sessionExternalId: string,
  ): Promise<AthleteMetric[]> {
    const token = this.requireAccessToken();

    const exercise = await this.client.getExercise(
      token,
      sessionExternalId,
      { zones: true },
    );

    return exerciseToMetrics(exercise);
  }

  async getAthleteMetrics(
    externalAthleteId: string,
    from: string,
    to: string,
  ): Promise<AthleteMetric[]> {
    const token = this.requireAccessToken();

    const exercises = await this.client.listExercises(token);

    const fromTime = Date.parse(from);
    const toTime = Date.parse(to);

    return exercises
      .filter((exercise) => {
        if (
          externalAthleteId &&
          polarUserId(exercise) !== externalAthleteId
        ) {
          return false;
        }

        const start = Date.parse(exercise.start_time ?? "");

        if (Number.isFinite(fromTime) && Number.isFinite(start)) {
          if (start < fromTime) {
            return false;
          }
        }

        if (Number.isFinite(toTime) && Number.isFinite(start)) {
          if (start > toTime) {
            return false;
          }
        }

        return true;
      })
      .flatMap((exercise) =>
        exerciseToMetrics(exercise, externalAthleteId),
      );
  }

  override async healthCheck(): Promise<HealthCheckResult> {
    const checkedAt = new Date().toISOString();

    if (!this.configured) {
      return {
        provider: this.provider,
        configured: false,
        healthy: false,
        message:
          "Set POLAR_CLIENT_ID, POLAR_CLIENT_SECRET and POLAR_REDIRECT_URL to enable the Polar AccessLink adapter.",
        checkedAt,
      };
    }

    return this.client.healthCheck();
  }
}
