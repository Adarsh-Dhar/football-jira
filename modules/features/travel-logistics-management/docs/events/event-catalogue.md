# Event catalogue — travel logistics management

Domain events emitted by this module (44 types).

| Event key | Name |
|---|---|
| `bookings.created` | `logi.bookings.created` |
| `bookings.updated` | `logi.bookings.updated` |
| `bookings.requested` | `logi.bookings.requested` |
| `bookings.confirmed` | `logi.bookings.confirmed` |
| `bookings.cancelled` | `logi.bookings.cancelled` |
| `disruptions.created` | `logi.disruptions.created` |
| `disruptions.updated` | `logi.disruptions.updated` |
| `disruptions.open` | `logi.disruptions.open` |
| `disruptions.mitigating` | `logi.disruptions.mitigating` |
| `disruptions.resolved` | `logi.disruptions.resolved` |
| `equipmentShipments.created` | `logi.equipment_shipments.created` |
| `equipmentShipments.updated` | `logi.equipment_shipments.updated` |
| `equipmentShipments.packed` | `logi.equipment_shipments.packed` |
| `equipmentShipments.in_transit` | `logi.equipment_shipments.in_transit` |
| `equipmentShipments.delivered` | `logi.equipment_shipments.delivered` |
| `itineraries.created` | `logi.itineraries.created` |
| `itineraries.updated` | `logi.itineraries.updated` |
| `itineraries.draft` | `logi.itineraries.draft` |
| `itineraries.published` | `logi.itineraries.published` |
| `transfers.created` | `logi.transfers.created` |
| `transfers.updated` | `logi.transfers.updated` |
| `transfers.requested` | `logi.transfers.requested` |
| `transfers.confirmed` | `logi.transfers.confirmed` |
| `transfers.done` | `logi.transfers.done` |
| `travelDocuments.created` | `logi.travel_documents.created` |
| `travelDocuments.updated` | `logi.travel_documents.updated` |
| `travelDocuments.pending` | `logi.travel_documents.pending` |
| `travelDocuments.verified` | `logi.travel_documents.verified` |
| `travelDocuments.missing` | `logi.travel_documents.missing` |
| `travelSafetyPlans.created` | `logi.travel_safety_plans.created` |
| `travelSafetyPlans.updated` | `logi.travel_safety_plans.updated` |
| `travelSafetyPlans.draft` | `logi.travel_safety_plans.draft` |
| `travelSafetyPlans.approved` | `logi.travel_safety_plans.approved` |
| `travellerManifest.created` | `logi.traveller_manifest.created` |
| `travellerManifest.updated` | `logi.traveller_manifest.updated` |
| `travellerManifest.confirmed` | `logi.traveller_manifest.confirmed` |
| `travellerManifest.cancelled` | `logi.traveller_manifest.cancelled` |
| `trips.created` | `logi.trips.created` |
| `trips.updated` | `logi.trips.updated` |
| `trips.planning` | `logi.trips.planning` |
| `trips.confirmed` | `logi.trips.confirmed` |
| `trips.in_progress` | `logi.trips.in_progress` |
| `trips.completed` | `logi.trips.completed` |
| `trips.cancelled` | `logi.trips.cancelled` |

Names follow `<module>.<domain>.<key>`; `created`, `updated` and
one event per status value are emitted automatically by the
generated services.
