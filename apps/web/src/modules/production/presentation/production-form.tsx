'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import {
  Form,
  FormGrid,
  FormSection,
  Input,
  NumberInput,
  Select,
  StickyFormActions,
  Textarea,
  type FormAction,
} from '../../../components/ui';
import { FormField } from '../../../components/ui/form-field';
import type { ProductionToolSelection } from '../../tooling';
import { productionVariantLabel } from '../domain/production';

const unavailableLabels = {
  archived: 'Матрица архивирована',
  inactive: 'Нет активной матрицы',
  repair: 'Матрица в ремонте',
  service_due: 'Матрица требует ТО',
} as const;

export function ProductionJobForm({
  action,
  selections,
}: {
  action: FormAction;
  selections: ProductionToolSelection[];
}) {
  const firstEligible =
    selections.find((selection) => selection.eligible) ?? selections[0];
  const [variantId, setVariantId] = useState(firstEligible?.variantId ?? '');
  const selected = useMemo(
    () => selections.find((selection) => selection.variantId === variantId),
    [selections, variantId],
  );
  const selectedTool = selected?.eligible ? selected.tool : null;

  return (
    <Form
      action={action}
      className="production-form"
      onReset={() => setVariantId(firstEligible?.variantId ?? '')}
      warnOnDiscard
    >
      <FormSection
        description="Задание фиксирует выполнение выпуска. Планирование, материалы и склад в него не входят."
        title="Основная информация"
      >
        <FormGrid columns={2}>
          <FormField
            description="Уникальный внутренний номер для поиска задания."
            id="production-internalNumber"
            label="Внутренний номер"
            name="internalNumber"
            required
          >
            <Input name="internalNumber" required />
          </FormField>
          <FormField
            description="Физический вариант изделия, который будет изготовлен."
            id="production-productVariantId"
            label="Изделие"
            name="productVariantId"
            required
          >
            <Select
              name="productVariantId"
              onChange={(event) => setVariantId(event.target.value)}
              required
              value={variantId}
            >
              {!selections.length ? <option value="">Нет доступных изделий</option> : null}
              {selections.map((selection) => (
                <option key={selection.variantId} value={selection.variantId}>
                  {productionVariantLabel(selection)}
                </option>
              ))}
            </Select>
          </FormField>
          <FormField
            description="Используется только активная матрица выбранного изделия. Архив, ремонт и просроченное ТО блокируют создание."
            id="production-toolId"
            label="Активная матрица"
            name="toolId"
            required
          >
            <Select name="toolId" required value={selectedTool?.id ?? ''} onChange={() => undefined}>
              {selectedTool ? (
                <option value={selectedTool.id}>
                  {selectedTool.internalNumber} · {selectedTool.name}
                </option>
              ) : (
                <option value="">
                  {selected?.reason
                    ? unavailableLabels[selected.reason]
                    : 'Сначала выберите изделие'}
                </option>
              )}
            </Select>
          </FormField>
          <FormField
            description="Плановый объём этого задания в штуках."
            id="production-quantity"
            label="Количество"
            name="quantity"
            required
          >
            <NumberInput min={1} name="quantity" required step={1} />
          </FormField>
        </FormGrid>
      </FormSection>

      <FormSection title="Комментарий">
        <FormField
          id="production-notes"
          label="Внутренний комментарий"
          name="notes"
          optional
        >
          <Textarea name="notes" rows={5} />
        </FormField>
      </FormSection>

      <StickyFormActions
        cancel={(
          <Link className="ui-button ui-button--quiet" href="/control/production">
            К реестру
          </Link>
        )}
        saveLabel="Создать задание"
      />
    </Form>
  );
}
