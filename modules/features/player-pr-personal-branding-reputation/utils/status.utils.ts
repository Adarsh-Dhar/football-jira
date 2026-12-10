/**
 * player-pr-personal-branding-reputation domain state machines. Every enum mirrors the
 * CHECK constraints in migrations.
 */

// AssetLibrary
export const ASSET_LIBRARY_STATUSES = [
  "pending_consent",
  "approved",
  "retired",
] as const;
export type AssetLibraryStatus = (typeof ASSET_LIBRARY_STATUSES)[number];

export const ASSET_LIBRARY_STATUS_TRANSITIONS: Record<
  AssetLibraryStatus,
  readonly string[]
> = {
  "pending_consent": ["approved", "retired"],
  "approved": ["pending_consent", "retired"],
  "retired": ["pending_consent", "approved"],
};

// BrandPartnerships
export const BRAND_PARTNERSHIPS_STATUSES = [
  "proposed",
  "active",
  "ended",
] as const;
export type BrandPartnershipsStatus = (typeof BRAND_PARTNERSHIPS_STATUSES)[number];

export const BRAND_PARTNERSHIPS_STATUS_TRANSITIONS: Record<
  BrandPartnershipsStatus,
  readonly string[]
> = {
  "proposed": ["active", "ended"],
  "active": ["proposed", "ended"],
  "ended": [],
};

// BrandProfiles
export const BRAND_PROFILES_STATUSES = [
  "draft",
  "active",
] as const;
export type BrandProfilesStatus = (typeof BRAND_PROFILES_STATUSES)[number];

export const BRAND_PROFILES_STATUS_TRANSITIONS: Record<
  BrandProfilesStatus,
  readonly string[]
> = {
  "draft": ["active"],
  "active": ["draft"],
};

// ContentCalendar
export const CONTENT_CALENDAR_STATUSES = [
  "idea",
  "drafted",
  "approved",
  "published",
] as const;
export type ContentCalendarStatus = (typeof CONTENT_CALENDAR_STATUSES)[number];

export const CONTENT_CALENDAR_STATUS_TRANSITIONS: Record<
  ContentCalendarStatus,
  readonly string[]
> = {
  "idea": ["drafted", "approved", "published"],
  "drafted": ["idea", "approved", "published"],
  "approved": ["idea", "drafted", "published"],
  "published": ["idea", "drafted", "approved"],
};

// ImageRightsConsents
export const IMAGE_RIGHTS_CONSENTS_STATUSES = [
  "active",
  "expired",
  "withdrawn",
] as const;
export type ImageRightsConsentsStatus = (typeof IMAGE_RIGHTS_CONSENTS_STATUSES)[number];

export const IMAGE_RIGHTS_CONSENTS_STATUS_TRANSITIONS: Record<
  ImageRightsConsentsStatus,
  readonly string[]
> = {
  "active": ["expired", "withdrawn"],
  "expired": [],
  "withdrawn": ["active", "expired"],
};

// MediaAppearances
export const MEDIA_APPEARANCES_STATUSES = [
  "scheduled",
  "attended",
  "missed",
  "cancelled",
] as const;
export type MediaAppearancesStatus = (typeof MEDIA_APPEARANCES_STATUSES)[number];

export const MEDIA_APPEARANCES_STATUS_TRANSITIONS: Record<
  MediaAppearancesStatus,
  readonly string[]
> = {
  "scheduled": ["attended", "missed", "cancelled"],
  "attended": ["scheduled", "missed", "cancelled"],
  "missed": ["scheduled", "attended", "cancelled"],
  "cancelled": [],
};

// MediaRequests
export const MEDIA_REQUESTS_STATUSES = [
  "received",
  "approved",
  "declined",
  "scheduled",
  "completed",
] as const;
export type MediaRequestsStatus = (typeof MEDIA_REQUESTS_STATUSES)[number];

export const MEDIA_REQUESTS_STATUS_TRANSITIONS: Record<
  MediaRequestsStatus,
  readonly string[]
> = {
  "received": ["approved", "declined", "scheduled", "completed"],
  "approved": ["received", "declined", "scheduled", "completed"],
  "declined": ["received", "approved", "scheduled", "completed"],
  "scheduled": ["received", "approved", "declined", "completed"],
  "completed": [],
};

// ReputationIncidents
export const REPUTATION_INCIDENTS_STATUSES = [
  "reported",
  "assessing",
  "responding",
  "closed",
] as const;
export type ReputationIncidentsStatus = (typeof REPUTATION_INCIDENTS_STATUSES)[number];

export const REPUTATION_INCIDENTS_STATUS_TRANSITIONS: Record<
  ReputationIncidentsStatus,
  readonly string[]
> = {
  "reported": ["assessing", "responding", "closed"],
  "assessing": ["reported", "responding", "closed"],
  "responding": ["reported", "assessing", "closed"],
  "closed": [],
};

// SponsorObligations
export const SPONSOR_OBLIGATIONS_STATUSES = [
  "scheduled",
  "completed",
  "missed",
] as const;
export type SponsorObligationsStatus = (typeof SPONSOR_OBLIGATIONS_STATUSES)[number];

export const SPONSOR_OBLIGATIONS_STATUS_TRANSITIONS: Record<
  SponsorObligationsStatus,
  readonly string[]
> = {
  "scheduled": ["completed", "missed"],
  "completed": [],
  "missed": ["scheduled", "completed"],
};

// Statements
export const STATEMENTS_STATUSES = [
  "draft",
  "legal_review",
  "approved",
  "issued",
] as const;
export type StatementsStatus = (typeof STATEMENTS_STATUSES)[number];

export const STATEMENTS_STATUS_TRANSITIONS: Record<
  StatementsStatus,
  readonly string[]
> = {
  "draft": ["legal_review", "approved", "issued"],
  "legal_review": ["draft", "approved", "issued"],
  "approved": ["draft", "legal_review", "issued"],
  "issued": ["draft", "legal_review", "approved"],
};

export function isValidTransition(
  transitions: Record<string, readonly string[]>,
  from: string,
  to: string,
): boolean {
  const allowed = transitions[from];
  return allowed !== undefined && allowed.includes(to);
}
