import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { ConfirmLeaveDialog, Form, FormField, FormValidationSummary, MoneyInput, PhoneInput, SearchSelect, StickyFormActions } from './index';
import { formValueSnapshot, isFormDirty, normalizeServerValidation } from './form';

describe('unified form system', () => {
  it('connects a required field to clear, actionable validation feedback', () => {
    const html = renderToStaticMarkup(<Form warnOnDiscard={false}><FormField description="Название увидит покупатель." error="Введите название товара." id="name" label="Название товара" required><input aria-invalid="true" id="name" /></FormField></Form>);
    expect(html).toContain('for="name"');
    expect(html).toContain('Обязательное поле');
    expect(html).toContain('Введите название товара.');
    expect(html).toContain('role="alert"');
  });

  it('keeps specialised controls native and accessible', () => {
    const html = renderToStaticMarkup(<><MoneyInput id="price" /><PhoneInput id="phone" /><SearchSelect id="vehicle" listId="vehicles" options={[{ label: 'Land Cruiser 100', value: 'Toyota Land Cruiser 100' }]} /></>);
    expect(html).toContain('type="number"');
    expect(html).toContain('type="tel"');
    expect(html).toContain('list="vehicles"');
    expect(html).toContain('<datalist id="vehicles">');
  });

  it('renders a stable save action area', () => {
    const html = renderToStaticMarkup(<Form warnOnDiscard={false}><StickyFormActions saveAndCloseLabel="Сохранить и закрыть" /></Form>);
    expect(html).toContain('Изменения сохранены');
    expect(html).toContain('Сохранить и закрыть');
  });

  it('uses snapshots so reverting every value clears the dirty state', () => {
    const initial = formValueSnapshot([['name', 'Крыло'], ['published', true]]);
    const changed = formValueSnapshot([['name', 'Крыло усиленное'], ['published', true]]);
    const restored = formValueSnapshot([['published', true], ['name', 'Крыло']]);
    expect(isFormDirty(initial, changed)).toBe(true);
    expect(isFormDirty(initial, restored)).toBe(false);
  });

  it('normalizes field and summary errors returned by a server action', () => {
    expect(normalizeServerValidation({ field: 'price', message: 'Цена должна быть больше нуля.', summary: 'Проверьте цену.' })).toEqual({ errors: [{ field: 'price', message: 'Цена должна быть больше нуля.', summary: 'Проверьте цену.' }], summary: 'Проверьте цену.' });
    expect(normalizeServerValidation({ errors: [{ field: 'vehicle', message: 'Выберите автомобиль.' }], summary: 'Проверьте форму.' })).toEqual({ errors: [{ field: 'vehicle', message: 'Выберите автомобиль.' }], summary: 'Проверьте форму.' });
  });

  it('keeps validation summary and leave dialog accessible', () => {
    const html = renderToStaticMarkup(<><Form warnOnDiscard={false}><FormValidationSummary /></Form><ConfirmLeaveDialog onLeave={() => undefined} onStay={() => undefined} open title="Покинуть без сохранения?" /></>);
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('Покинуть без сохранения?');
  });
});
