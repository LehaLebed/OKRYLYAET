# Design system v1

OKRYLYAET uses one shared, light interface system for the public website and the control panel. It is intentionally restrained: white surfaces, quiet blue accents, readable Russian typography, and useful information before decoration.

## Tokens

The canonical tokens live in `apps/web/src/app/styles.css`. Use semantic variables rather than literal colours or isolated spacing values.

| Purpose | Token |
| --- | --- |
| Page background | `--color-page` |
| Primary surface | `--color-surface` |
| Quiet/selected surface | `--color-surface-subtle`, `--color-surface-selected` |
| Primary/secondary text | `--color-text`, `--color-text-secondary` |
| Brand action | `--color-brand`, `--color-brand-hover` |
| Borders | `--color-border`, `--color-border-strong` |
| Semantic feedback | `--color-success`, `--color-warning`, `--color-danger` and paired surface tokens |

Spacing uses the `--space-*` scale. Radius, elevation, typography, control height and motion are also centralized. New components must consume these tokens.

## Components

Shared components are exported from `apps/web/src/components/ui`. They include actions, field controls, feedback, surfaces, data presentation, navigation and overlay primitives. `PageHeader`, `StatusBadge`, `TableToolbar`, `TableSkeleton`, `Pagination`, `Tooltip`, `Message` and the common Lucide icon map are the canonical foundations for new control screens. Prefer composition: combine `Card`, `Field`, `Badge`, `PriceDisplay` and `DefinitionList` instead of creating a specialized copy of each.

## Interaction rules

- Primary, secondary, ghost and danger button variants convey action hierarchy.
- Loading buttons set `aria-busy` and block repeated submissions.
- Every status uses a named `StatusBadge`; colour is never the only signal.
- Tooltips supplement an accessible labelled trigger and may not hold essential instructions.
- Empty states explain the absence and can offer a primary and secondary action.
- Tables are composed from `TableToolbar`, `Table`, `TableSkeleton`, `Pagination` and an explicit empty state as needed by the screen.

## Dark-mode foundation

Semantic tokens have a `[data-theme="dark"]` mapping for future use. The
application remains intentionally light until a product decision enables a
theme switch.

The stable visual review route is `/design-system`. It is the first place to review additions to the shared system.

## Density

Public screens are spacious and explanatory. Control-panel screens use the same tokens but reduce padding and bring operational status closer to the corresponding action. Neither mode changes the brand colour, typography or focus treatment.
