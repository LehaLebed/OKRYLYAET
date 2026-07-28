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

## Forms

Every operational form is composed from the shared form system in
`apps/web/src/components/ui`:

- `Form` provides dirty-state tracking and warns before a user leaves with
  unsaved changes. It manages interaction only; Zod and server actions remain
  authoritative for validation and persistence.
- `FormSection` and `FormGrid` create single-column, two-column and collapsible
  layouts. The grid becomes one column on small screens.
- `FormField`, `FormLabel`, `RequiredMark`, `OptionalMark`,
  `FieldDescription` and `FieldMessage` keep labels and helper, warning,
  success, and error states consistent.
- Use `Input`, `Textarea`, `NumberInput`, `MoneyInput`, `PhoneInput`,
  `EmailInput`, `UrlInput`, `Checkbox`, `Switch`, `RadioGroup`, `Select`,
  `MultiSelect`, `SearchSelect`, `DatePicker`, `FilePicker` and `ImagePicker`
  rather than raw controls in Control screens.
- `StickyFormActions` provides Save, optional Save & Close, and Cancel areas.
  A form must only expose actions that its server workflow actually supports.

### Validation and messages

Required validation text is specific, actionable and written in Russian. Do not
display generic messages such as “Invalid input”. Prefer “Введите название
товара.”, “Цена должна быть больше нуля.” and “Выберите автомобиль.”

Server-side Zod validation defines the final decision. The field message state
only presents the result: error for a blocking issue, warning for a reviewable
fact, success for a verified value, and helper text for context. State is never
communicated by colour alone.

### Accessibility and keyboard behavior

Every field has an associated label and uses native input semantics. Error
messages use an alert role; keyboard order follows visual order. Enter submits
only when the form has a valid submit action, and Escape remains reserved for
dismissing dialogs. File, image, multiple-select, search-select and date
controls deliberately begin as native accessible foundations; they can gain
data sources or richer picking UI later without changing form ownership.

### Form lifecycle and context

`Form` owns a `FormContext`; its controls read `dirty`, `saving`, `readonly`,
`disabled`, `loading` and validation state directly instead of receiving those
facts through screen-level prop chains. A form captures a normalized snapshot
after its initial values render. It becomes dirty only when the current snapshot
differs, becomes clean when the user restores all original values, and captures
a new snapshot after a successful server action or reset.

For in-application navigation, `ConfirmLeaveDialog` replaces ad-hoc browser
confirm calls. It traps keyboard focus, supports Escape to stay, and may also be
used outside forms. Browser close/refresh continues to use the browser's native
last-resort warning, because custom dialogs cannot safely replace it.

### Validation flow and server errors

Native invalid fields produce a `FormValidationSummary` above the form. The
first invalid field is focused and scrolled into view; each field also receives
an `aria-invalid` state through form context. Labels should provide a specific
`validationMessage` when native required/range wording would be too vague.

A server action may return either one error or a grouped result:

```ts
{ field: 'price', message: 'Цена должна быть больше нуля.', summary: 'Проверьте цену.' }

// or
{ summary: 'Проверьте форму.', errors: [{ field: 'vehicle', message: 'Выберите автомобиль.' }] }
```

The form maps these responses to the summary and matching `FormField` without
throwing raw validation output into the interface. A successful action clears
server errors and resets the dirty snapshot. Unexpected persistence failures
show a concise recovery message rather than a technical exception.

The stable visual review route is `/design-system`. It is the first place to review additions to the shared system.

## Density

Public screens are spacious and explanatory. Control-panel screens use the same tokens but reduce padding and bring operational status closer to the corresponding action. Neither mode changes the brand colour, typography or focus treatment.
