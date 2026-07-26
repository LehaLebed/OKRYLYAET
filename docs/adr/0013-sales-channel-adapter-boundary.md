# ADR 0013: Sales Channel Adapter Boundary

- Status: Accepted
- Date: 2026-07-25

All external channel behavior is isolated behind `SalesChannelAdapter`: validate a normalized record, generate an export, publish, update, deactivate, and query listing status. Unsupported operations return an explicit unsupported result; they never silently simulate publication.

The catalog domain exposes a normalized internal record, not FarPost/Avito/Japancar payload fields. This permits file exports, hosted feeds, and direct API synchronization without contaminating core catalog rules or browser code with vendor contracts and credentials.
