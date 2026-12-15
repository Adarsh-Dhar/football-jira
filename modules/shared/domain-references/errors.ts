// Error type for domain-reference violations. Services translate
// this into their module's own error catalogue entry; keeping a
// single shared shape means every module reports the same detail.
export class DomainReferenceError extends Error {
  readonly code = "DOMAIN_REFERENCE_VIOLATION";
  readonly referenceType: string;
  readonly referenceId: string;
  readonly clubId: string;

  constructor(referenceType: string, referenceId: string, clubId: string) {
    super(
      `${referenceType} '${referenceId}' does not exist in club '${clubId}'`,
    );
    this.name = "DomainReferenceError";
    this.referenceType = referenceType;
    this.referenceId = referenceId;
    this.clubId = clubId;
  }
}
