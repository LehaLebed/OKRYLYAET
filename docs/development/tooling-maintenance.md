# Tooling maintenance lifecycle

This sprint extends the Tooling registry with immutable maintenance and shot
history. The later [product integration](tooling-product-integration.md) adds
creation, activation, replacement and archive events to the same journal. None
of these events creates production, warehouse, write-off or R&D workflows.

## Event model

`mold_lifecycle_event` belongs to one physical mold and stores:

- event date;
- controlled event type;
- performer for maintenance records;
- optional comment;
- shot count after/at the event;
- positive shot delta for counter changes;
- authenticated recorder and idempotency key;
- creation timestamp.

Product-integration events may also reference a ProductVariant and replacement
mold. Those fields remain empty for maintenance and shot-counter events.

Events are append-only. They are ordered by event date and then by recording
time. They are never updated or deleted.

Maintenance types are:

| Stored value | Interface label |
| --- | --- |
| `scheduled_maintenance` | Плановое ТО |
| `repair` | Ремонт |
| `polishing` | Полировка |
| `cleaning` | Очистка |
| `diagnostics` | Диагностика |

`shot_increment` is reserved for the `+ Съёмы` command and is not offered as a
maintenance type.

## Shot counter

An existing mold's `currentShots` is read-only in the master-data form. Staff
increase it through `+ Съёмы`. The counter update and history insert run in one
database transaction under a row lock. A stable idempotency key prevents a
repeated request from increasing the counter twice.

The command changes Tooling data only. It does not create a production event,
consume stock or write off a mold.

## Service schedule

`nextServiceAtShots` is the persisted service threshold. Each counter change
derives the remaining shots from that threshold. When a schedule has an
interval but no threshold, create/edit initializes the threshold from the
current counter plus the interval.

Only a `scheduled_maintenance` event moves the threshold to:

```text
shot count at maintenance + service interval
```

Repair, polishing, cleaning and diagnostics remain historical facts and do not
silently reset the planned-maintenance interval or change the mold status.

## Derived health

The interface derives one primary health state:

| State | Rule |
| --- | --- |
| Норма | No condition below applies. |
| Скоро ТО | The service threshold is within the final 20% of the service interval. |
| Требуется ТО | The current counter reached or passed the service threshold. |
| Ресурс исчерпан | The current counter reached or passed `maxShots`. |

The registry also keeps the existing resource warning for less than 20%
remaining resource.

Tooling displays usage as unavailable when the mold is in `repair`, service is
due, or its passport resource is exhausted. This is an informational Tooling
rule only; there is no production integration in this sprint.

## Dashboard and filters

The Tooling registry displays counts for all non-archived molds, service due,
repair status and less than 20% remaining resource. The attention filter uses
the same derived conditions as the cards. Status and product filters remain
independent.

## Forms and accessibility

Shot and maintenance commands use the shared Form architecture and server error
mapping. Every field has a visible label and helper text where terminology may
be unclear. Health and availability use text labels in addition to semantic
colour. The timeline uses native ordered-list, time and heading semantics.
