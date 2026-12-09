import {
  ContractOnlyProvider,
} from "../common/provider-port.ts";

export interface NutritionProviderPort {
  getMealPlan(
    playerReference: string,
    date: string,
  ): Promise<unknown>;
}

export interface CateringProviderPort {
  createMealCount(input: {
    eventReference: string;
    mealDate: string;
    headcount: number;
    dietaryCodes?: string[];
  }): Promise<{
    externalReference: string;
  }>;
}

export interface TravelProviderPort {
  createBooking(
    input: Record<string, unknown>,
  ): Promise<{
    externalReference: string;
    status: string;
  }>;

  getBooking(
    reference: string,
  ): Promise<unknown>;
}

export interface HrProviderPort {
  getStaffProfile(
    staffReference: string,
  ): Promise<unknown>;
}

export interface CrmProviderPort {
  createFamilyContact(
    input: Record<string, unknown>,
  ): Promise<{
    externalReference: string;
  }>;
}

export interface AccountingProviderPort {
  createInvoice(
    input: Record<string, unknown>,
  ): Promise<{
    externalReference: string;
    status: string;
  }>;
}

export interface InventoryProviderPort {
  getStockItem(
    externalItemId: string,
  ): Promise<{
    externalItemId: string;
    quantity: number;
    unit?: string;
  }>;
}

export class UnconfiguredNutritionProvider
  extends ContractOnlyProvider
  implements NutritionProviderPort
{
  readonly provider = "nutrition";

  async getMealPlan(): Promise<unknown> {
    throw new Error(
      "Select nutrition platform and API contract",
    );
  }
}

export class UnconfiguredCateringProvider
  extends ContractOnlyProvider
  implements CateringProviderPort
{
  readonly provider = "catering";

  async createMealCount(): Promise<{
    externalReference: string;
  }> {
    throw new Error(
      "Select catering provider and API contract",
    );
  }
}

export class UnconfiguredTravelProvider
  extends ContractOnlyProvider
  implements TravelProviderPort
{
  readonly provider = "travel-booking";

  async createBooking(): Promise<{
    externalReference: string;
    status: string;
  }> {
    throw new Error(
      "Select travel provider and API contract",
    );
  }

  async getBooking(): Promise<unknown> {
    throw new Error(
      "Travel provider is not configured",
    );
  }
}

export class UnconfiguredHrProvider
  extends ContractOnlyProvider
  implements HrProviderPort
{
  readonly provider = "hr";

  async getStaffProfile(): Promise<unknown> {
    throw new Error(
      "Select HR platform and API contract",
    );
  }
}

export class UnconfiguredCrmProvider
  extends ContractOnlyProvider
  implements CrmProviderPort
{
  readonly provider = "crm";

  async createFamilyContact(): Promise<{
    externalReference: string;
  }> {
    throw new Error(
      "Select CRM platform and API contract",
    );
  }
}

export class UnconfiguredAccountingProvider
  extends ContractOnlyProvider
  implements AccountingProviderPort
{
  readonly provider = "accounting";

  async createInvoice(): Promise<{
    externalReference: string;
    status: string;
  }> {
    throw new Error(
      "Select accounting platform and API contract",
    );
  }
}

export class UnconfiguredInventoryProvider
  extends ContractOnlyProvider
  implements InventoryProviderPort
{
  readonly provider = "inventory";

  async getStockItem(): Promise<{
    externalItemId: string;
    quantity: number;
    unit?: string;
  }> {
    throw new Error(
      "Select inventory/procurement platform and API contract",
    );
  }
}
