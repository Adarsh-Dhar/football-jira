import {
  ContractOnlyProvider,
} from "../common/provider-port.ts";

export interface StaffCheckStatus {
  providerReference: string;

  status:
    | "not_started"
    | "pending"
    | "clear"
    | "review_required"
    | "expired"
    | "unknown";

  checkedAt?: string;
  expiresAt?: string;
}

export interface DbsCheckProviderPort {
  startCheck(input: {
    staffReference: string;
    checkType: string;
  }): Promise<StaffCheckStatus>;

  getCheckStatus(
    providerReference: string,
  ): Promise<StaffCheckStatus>;
}

export interface QualificationProviderPort {
  verifyQualification(input: {
    staffReference: string;
    qualificationReference: string;
  }): Promise<StaffCheckStatus>;
}

export class UnconfiguredDbsProvider
  extends ContractOnlyProvider
  implements DbsCheckProviderPort
{
  readonly provider = "dbs-check-provider";

  async startCheck(): Promise<StaffCheckStatus> {
    throw new Error(
      "Select an eligible DBS umbrella body/provider and approved workflow",
    );
  }

  async getCheckStatus(): Promise<StaffCheckStatus> {
    throw new Error(
      "DBS provider is not configured",
    );
  }
}

export class UnconfiguredQualificationProvider
  extends ContractOnlyProvider
  implements QualificationProviderPort
{
  readonly provider = "coach-qualification-verification";

  async verifyQualification(): Promise<StaffCheckStatus> {
    throw new Error(
      "Select the relevant FA/qualification provider and authorised access route",
    );
  }
}
