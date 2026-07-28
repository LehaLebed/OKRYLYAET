import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import {
  ConfirmLeaveDialog,
  Form,
  StickyFormActions,
  useFormContext,
} from './form';
import { Input, MoneyInput } from './form-controls';
import { FormField } from './form-field';

function ContextProbe() {
  const form = useFormContext();
  return (
    <output
      data-dirty={form.dirty}
      data-initial={form.initialValues.name}
      data-value={form.values.name}
    />
  );
}

describe('unified form components', () => {
  it('exposes initial and current values through FormContext', () => {
    const html = renderToStaticMarkup(
      <Form initialValues={{ name: 'Крыло' }} warnOnDiscard={false}>
        <ContextProbe />
      </Form>,
    );

    expect(html).toContain('data-initial="Крыло"');
    expect(html).toContain('data-value="Крыло"');
  });

  it('renders a validation summary with focusable field errors', () => {
    const html = renderToStaticMarkup(
      <Form
        validationErrors={{ name: ['Введите название.'] }}
        warnOnDiscard={false}
      >
        <FormField id="name" label="Название">
          <Input name="name" />
        </FormField>
      </Form>,
    );

    expect(html).toContain('Проверьте форму');
    expect(html).toContain('<button type="button">Введите название.</button>');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="name-error"');
    expect(html).toContain('id="name-error"');
  });

  it('renders server field and form-level errors', () => {
    const html = renderToStaticMarkup(
      <Form
        serverErrors={{
          fieldErrors: { price: ['Проверьте цену.'] },
          formError: 'Сохранение недоступно.',
        }}
        warnOnDiscard={false}
      >
        <FormField id="price-field" label="Цена" name="price">
          <MoneyInput name="price" />
        </FormField>
      </Form>,
    );

    expect(html).toContain('Сохранение недоступно.');
    expect(html).toContain('Проверьте цену.');
    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="price-field-error"');
  });

  it('reads dirty and actions from context in StickyFormActions', () => {
    const html = renderToStaticMarkup(
      <Form initialValues={{ name: 'Крыло' }} warnOnDiscard={false}>
        <StickyFormActions />
      </Form>,
    );

    expect(html).toContain('Изменения сохранены');
    expect(html).toContain('Сбросить');
    expect(html).toContain('Сохранить');
  });

  it('renders an accessible confirm-leave dialog with stay and leave actions', () => {
    const html = renderToStaticMarkup(
      <ConfirmLeaveDialog
        onLeave={() => undefined}
        onStay={() => undefined}
        open
      />,
    );

    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('data-dialog-initial-focus="true"');
    expect(html).toContain('Остаться');
    expect(html).toContain('Покинуть страницу');
  });
});
