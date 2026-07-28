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

Shared components are exported from `apps/web/src/components/ui`. They include actions, field controls, feedback, surfaces, data presentation, navigation and overlay primitives. Prefer composition: combine `Card`, `Field`, `Badge`, `PriceDisplay` and `DefinitionList` instead of creating a specialized copy of each.

The stable visual review route is `/design-system`. It is the first place to review additions to the shared system.

## Unified forms

Operational forms use `Form` and the controls exported from
`apps/web/src/components/ui`. The system owns interaction state only. Business
rules, authorization, Zod validation and persistence remain at their existing
application and server boundaries.

Use `FormSection` for a bounded group, `FormGrid` for responsive one- or
two-column layout, `FormField` for labels and messages, and shared native
controls such as `Input`, `Textarea`, `NumberInput`, `MoneyInput`, `Select` and
`RadioGroup`. Do not add a local form state container or a manual dirty boolean.

### FormContext API

`useFormContext()` exposes:

| Value | Purpose |
| --- | --- |
| `initialValues` | Normalized snapshot that represents the last saved/reset state. |
| `values` | Current normalized form values. |
| `validationErrors` | Client/native validation errors keyed by field name or id. |
| `serverErrors` | Server field errors keyed by field name or id. |
| `formError` | Form-level server failure. |
| `dirty` | Whether the current snapshot differs from `initialValues`. |
| `submitting` | Whether the shared form action is in progress. |
| `submit(submitter?)` | Requests submission through the owning form. |
| `reset()` | Restores the last initial/saved snapshot and clears errors. |
| `focusField(field)` | Focuses and scrolls to a named control. |

Controls also consume `disabled`, `readonly`, `loading` and merged `errors`.
Consumers must not create a second source of truth for these states.

### Lifecycle and dirty tracking

1. After controls render, `Form` reads their browser-applied default values and
   records a normalized initial snapshot.
2. Each change reads a new current snapshot. Key ordering and repeated values
   are normalized before comparison.
3. `dirty` is true only while current and initial snapshots differ. Restoring a
   field to its original value therefore clears dirty without an `onChange`
   boolean.
4. `reset()` restores the complete initial snapshot and clears validation and
   server errors.
5. A successful action promotes the current values to the new initial
   snapshot. Navigation is no longer blocked after that promotion.

`NavigationGuardProvider` is mounted once at the application boundary. Dirty
forms register with it; clean forms do not block anything. The guard covers
internal links, guarded `router.push` / `router.replace`, browser back and
forward traversal, and restores a cancelled history transition. Confirmed
internal transitions continue through the Next.js client router.

Client components that navigate programmatically while a form may be dirty
must use `useGuardedRouter()` instead of importing `useRouter()` directly. It
keeps the normal `push`, `replace`, `back`, `forward`, `refresh` and `prefetch`
surface while routing destructive transitions through the shared guard.

`ConfirmLeaveDialog` uses the shared `Dialog` primitive. It traps focus,
supports Escape, returns focus on cancellation and offers explicit stay/leave
actions. A successful save promotes the snapshot, unregisters the blocker and
closes any obsolete pending confirmation. The native `beforeunload` warning is
reserved for closing/reloading the tab and external document navigation that
cannot be completed through the client router.

The provider uses scoped event listeners and history-entry metadata with
cleanup. It does not replace or monkey-patch `window.history` or the Next.js
router.

### Validation and focus

Pass synchronous client validation through `validate(values)` and keep
server-side validation authoritative. Native required, type and range failures
are converted to field messages. `ValidationSummary` appears above the form,
lists validation and server errors, and links each field error to its control.
After a failed submit the first available invalid field is focused and scrolled
into view; when no field target exists, focus moves to the summary.

`FormField` and shared controls connect messages with `aria-describedby` and
set `aria-invalid`. Error text must be specific and actionable; state must not
be conveyed by colour alone. When a control's DOM `id` differs from its request
field name, pass that field name to `FormField` through `name`; server errors
remain keyed by the request field name.

### Server errors

`mapServerErrors(payload)` converts endpoint-independent payloads into:

```ts
{
  fieldErrors: { price: ['Цена должна быть больше нуля.'] },
  formError: 'Проверьте форму.'
}
```

It accepts the shared `fieldErrors` shape, arrays of `{ field, message }`, and
Zod-style `{ issues: [{ path, message }] }`. An endpoint with another response
shape supplies `serverErrorMapper` to `Form`; `FormContext` must never import
or identify a concrete API endpoint.

### StickyFormActions rules

`StickyFormActions` reads `dirty`, `submitting`, `submit` and `reset` from its
nearest `FormContext`. It does not own form state. Save and reset are disabled
for a clean form and while submission is in progress. Use custom children only
when an existing workflow needs an additional supported action; do not recreate
dirty tracking or submission state in the screen.

Search/filter forms that navigate immediately may use `Form` with
`warnOnDiscard={false}` and their normal submit button instead of sticky
actions.

## Density

Public screens are spacious and explanatory. Control-panel screens use the same tokens but reduce padding and bring operational status closer to the corresponding action. Neither mode changes the brand colour, typography or focus treatment.
