import { describe, expect, it } from 'vitest';

import {
  commitFormSnapshot,
  createFormSnapshotState,
  firstErrorField,
  isFormDirty,
  mapServerErrors,
  resetFormSnapshot,
  shouldConfirmFormLeave,
  updateFormSnapshotValues,
} from './form-state';

describe('form snapshots', () => {
  it('becomes dirty after a value changes', () => {
    const initial = createFormSnapshotState({ name: 'Крыло' });
    const changed = updateFormSnapshotValues(initial, { name: 'Крыло усиленное' });

    expect(isFormDirty(changed)).toBe(true);
  });

  it('clears dirty when the value returns to its initial value', () => {
    const initial = createFormSnapshotState({ name: 'Крыло', published: 'yes' });
    const changed = updateFormSnapshotValues(initial, {
      name: 'Крыло усиленное',
      published: 'yes',
    });
    const restored = updateFormSnapshotValues(changed, {
      published: 'yes',
      name: 'Крыло',
    });

    expect(isFormDirty(restored)).toBe(false);
  });

  it('reset restores the current values from the initial snapshot', () => {
    const changed = updateFormSnapshotValues(
      createFormSnapshotState({ quantity: '1' }),
      { quantity: '5' },
    );
    const reset = resetFormSnapshot(changed);

    expect(reset.values).toEqual({ quantity: '1' });
    expect(isFormDirty(reset)).toBe(false);
  });

  it('successful save commits current values as the new snapshot', () => {
    const changed = updateFormSnapshotValues(
      createFormSnapshotState({ price: '14000' }),
      { price: '15000' },
    );
    const saved = commitFormSnapshot(changed);

    expect(saved.initialValues).toEqual({ price: '15000' });
    expect(saved.values).toEqual({ price: '15000' });
    expect(isFormDirty(saved)).toBe(false);
  });
});

describe('form errors', () => {
  it('maps a server field error', () => {
    expect(
      mapServerErrors({
        errors: [{ field: 'price', message: 'Цена должна быть больше нуля.' }],
      }),
    ).toEqual({
      fieldErrors: { price: ['Цена должна быть больше нуля.'] },
      formError: undefined,
    });
  });

  it('maps a server form-level error', () => {
    expect(mapServerErrors({ formError: 'Не удалось сохранить форму.' })).toEqual({
      fieldErrors: {},
      formError: 'Не удалось сохранить форму.',
    });
  });

  it('selects the first available invalid field for focus', () => {
    expect(
      firstErrorField(
        {
          missing: ['Недоступное поле'],
          price: ['Проверьте цену'],
          quantity: ['Проверьте количество'],
        },
        ['name', 'price', 'quantity'],
      ),
    ).toBe('price');
  });
});

describe('confirm leave', () => {
  it('opens only for an unmodified navigation with unsaved changes', () => {
    expect(
      shouldConfirmFormLeave({
        dirty: true,
        target: '',
        warnOnDiscard: true,
      }),
    ).toBe(true);
    expect(
      shouldConfirmFormLeave({
        dirty: false,
        target: '',
        warnOnDiscard: true,
      }),
    ).toBe(false);
    expect(
      shouldConfirmFormLeave({
        dirty: true,
        modifiedClick: true,
        target: '',
        warnOnDiscard: true,
      }),
    ).toBe(false);
  });
});
