# ADR 0010: Production Uses Configurable Stages and Append-Only Events

- Status: Accepted
- Date: 2026-07-25

ProductionTask owns assignment/current stage; ProductionStageEvent is immutable history. Stage definitions are data/configuration, seeded with the approved workflow. This preserves future stage changes without rewriting tasks.
