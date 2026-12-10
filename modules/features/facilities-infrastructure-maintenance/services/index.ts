export {
  AssetsService,
  getAssetsService,
} from "./assets.service.ts";
export type {
  AssetsListQuery,
  CreateAssetsInput,
  UpdateAssetsInput,
} from "./assets.service.ts";

export {
  BookingsService,
  getBookingsService,
} from "./bookings.service.ts";
export type {
  BookingsListQuery,
  CreateBookingsInput,
  UpdateBookingsInput,
} from "./bookings.service.ts";

export {
  CleaningSchedulesService,
  getCleaningSchedulesService,
} from "./cleaning-schedules.service.ts";
export type {
  CleaningSchedulesListQuery,
  CreateCleaningSchedulesInput,
  UpdateCleaningSchedulesInput,
} from "./cleaning-schedules.service.ts";

export {
  ContractorsService,
  getContractorsService,
} from "./contractors.service.ts";
export type {
  ContractorsListQuery,
  CreateContractorsInput,
  UpdateContractorsInput,
} from "./contractors.service.ts";

export {
  FacilitiesService,
  getFacilitiesService,
} from "./facilities.service.ts";
export type {
  FacilitiesListQuery,
  CreateFacilitiesInput,
  UpdateFacilitiesInput,
} from "./facilities.service.ts";

export {
  IncidentsService,
  getIncidentsService,
} from "./incidents.service.ts";
export type {
  IncidentsListQuery,
  CreateIncidentsInput,
  UpdateIncidentsInput,
} from "./incidents.service.ts";

export {
  InspectionsService,
  getInspectionsService,
} from "./inspections.service.ts";
export type {
  InspectionsListQuery,
  CreateInspectionsInput,
  UpdateInspectionsInput,
} from "./inspections.service.ts";

export {
  MaintenanceSchedulesService,
  getMaintenanceSchedulesService,
} from "./maintenance-schedules.service.ts";
export type {
  MaintenanceSchedulesListQuery,
  CreateMaintenanceSchedulesInput,
  UpdateMaintenanceSchedulesInput,
} from "./maintenance-schedules.service.ts";

export {
  RepairRequestsService,
  getRepairRequestsService,
} from "./repair-requests.service.ts";
export type {
  RepairRequestsListQuery,
  CreateRepairRequestsInput,
  UpdateRepairRequestsInput,
} from "./repair-requests.service.ts";

export {
  VehiclesService,
  getVehiclesService,
} from "./vehicles.service.ts";
export type {
  VehiclesListQuery,
  CreateVehiclesInput,
  UpdateVehiclesInput,
} from "./vehicles.service.ts";

export { configureFacAccess } from "./access.providers.ts";