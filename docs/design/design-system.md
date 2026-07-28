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

The stable visual review route is `/design-system`. It is the first place to review additions to the shared system.

## Density

Public screens are spacious and explanatory. Control-panel screens use the same tokens but reduce padding and bring operational status closer to the corresponding action. Neither mode changes the brand colour, typography or focus treatment.
