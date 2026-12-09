import { requestJson } from "../common/http-client.ts";
import type { HealthCheckResult } from "../common/provider-port.ts";

export interface RouteInput {
  origin: string;
  destination: string;

  travelMode?:
    | "DRIVE"
    | "BICYCLE"
    | "WALK"
    | "TRANSIT";

  departureTime?: string;
}

export class GoogleMapsRoutesClient {
  constructor(
    private readonly apiKey: string,
  ) {
    if (!apiKey) {
      throw new Error(
        "Google Maps API key is required",
      );
    }
  }

  computeRoute(
    input: RouteInput,
  ): Promise<unknown> {
    return requestJson(
      "https://routes.googleapis.com/directions/v2:computeRoutes",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "X-Goog-Api-Key": this.apiKey,
          "X-Goog-FieldMask":
            "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline,routes.legs",
        },
        body: JSON.stringify({
          origin: {
            address: input.origin,
          },

          destination: {
            address: input.destination,
          },

          travelMode: input.travelMode ?? "DRIVE",
          departureTime: input.departureTime,
          languageCode: "en-GB",
          units: "METRIC",
        }),
      },
      {
        provider: "Google Maps Routes",
      },
    );
  }

  async healthCheck(): Promise<HealthCheckResult> {
    // Google Maps has no cheap authenticated ping; the key is
    // validated on the first paid request.
    return {
      provider: "google-maps",
      configured: true,
      checkedAt: new Date().toISOString(),
      message:
        "Key present; Routes API validates it on first request",
    };
  }
}
