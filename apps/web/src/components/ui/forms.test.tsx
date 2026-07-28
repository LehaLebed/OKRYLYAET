import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { Form, FormField, MoneyInput, PhoneInput, SearchSelect, StickyFormActions } from './index';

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
    expect(html).toContain('Есть несохранённые изменения');
    expect(html).toContain('Сохранить и закрыть');
  });
});
