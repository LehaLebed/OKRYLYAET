# Accessibility

All shared controls provide a visible `:focus-visible` treatment, keyboard-operable native controls and semantic feedback roles. Do not remove these behaviours in feature CSS.

- Preserve native button, input, label and table semantics.
- Dialogs use `role="dialog"`, `aria-modal` and a labelled heading; Escape and backdrop dismissal are supported.
- Do not convey selection or error only by colour.
- Maintain comfortable touch controls at least as large as the shared control height.
- Use the `prefers-reduced-motion` override already defined in global styles.
- Check public screens at 320 px, 375 px and 430 px without horizontal scrolling.

For new interactive controls, test keyboard tab order, focus visibility and an accessible name before considering the component complete.
