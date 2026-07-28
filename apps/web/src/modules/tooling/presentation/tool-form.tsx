'use client';

import Link from 'next/link';

import {
  DatePicker,
  Form,
  FormGrid,
  FormSection,
  Input,
  MoneyInput,
  NumberInput,
  Select,
  StickyFormActions,
  Textarea,
  type FormAction,
} from '../../../components/ui';
import { FormField } from '../../../components/ui/form-field';
import type { ToolProduct, ToolRecord } from '../application/tooling';
import {
  toolStatusLabels,
  toolStatusValues,
} from '../domain/tool';

type ToolFormProps = {
  action: FormAction;
  products: ToolProduct[];
  record?: ToolRecord;
  readonly?: boolean;
};

const editableStatuses = toolStatusValues.filter((status) => status !== 'archived');

const dateValue = (value: string | null | undefined) => value ?? '';
const moneyValue = (minor: number | null | undefined) =>
  minor === null || minor === undefined ? '' : String(minor / 100);

export function ToolForm({ action, products, readonly = false, record }: ToolFormProps) {
  return (
    <Form action={action} className="tooling-form" readonly={readonly} warnOnDiscard={!readonly}>
      <FormSection
        description="Идентификация и текущее состояние матрицы в реестре."
        title="Основная информация"
      >
        <FormGrid columns={2}>
          <FormField
            description="Уникальный номер для маркировки и поиска."
            id="tool-internalNumber"
            label="Внутренний номер"
            name="internalNumber"
            required
          >
            <Input
              defaultValue={record?.internalNumber}
              name="internalNumber"
              required
            />
          </FormField>
          <FormField id="tool-name" label="Название" name="name" required>
            <Input defaultValue={record?.name} name="name" required />
          </FormField>
          <FormField
            description="Изделие, для которого используется матрица."
            id="tool-productId"
            label="Изделие"
            name="productId"
            required
          >
            <Select defaultValue={record?.productId ?? ''} name="productId" required>
              <option disabled value="">Выберите изделие</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>{product.name}</option>
              ))}
            </Select>
          </FormField>
          <FormField id="tool-status" label="Статус" name="status" required>
            <Select defaultValue={record?.status ?? 'draft'} name="status" required>
              {editableStatuses.map((status) => (
                <option key={status} value={status}>{toolStatusLabels[status]}</option>
              ))}
              {record?.status === 'archived' ? (
                <option value="archived">{toolStatusLabels.archived}</option>
              ) : null}
            </Select>
          </FormField>
          <FormField
            description="Номер конструктивной версии, начиная с 1."
            id="tool-version"
            label="Версия"
            name="version"
            required
          >
            <NumberInput
              defaultValue={record?.version ?? 1}
              min={1}
              name="version"
              required
              step={1}
            />
          </FormField>
          <FormField id="tool-storageLocation" label="Место хранения" name="storageLocation" optional>
            <Input defaultValue={record?.storageLocation ?? ''} name="storageLocation" />
          </FormField>
          <FormField id="tool-manufacturer" label="Изготовитель" name="manufacturer" optional>
            <Input defaultValue={record?.manufacturer ?? ''} name="manufacturer" />
          </FormField>
          <FormField id="tool-manufacturedAt" label="Дата изготовления" name="manufacturedAt" optional>
            <DatePicker defaultValue={dateValue(record?.manufacturedAt)} name="manufacturedAt" />
          </FormField>
          <FormField id="tool-purchasedAt" label="Дата покупки" name="purchasedAt" optional>
            <DatePicker defaultValue={dateValue(record?.purchasedAt)} name="purchasedAt" />
          </FormField>
          <FormField
            description="Сумма в рублях; в базе хранится без потери копеек."
            id="tool-purchasePrice"
            label="Цена покупки"
            name="purchasePrice"
            optional
          >
            <MoneyInput
              defaultValue={moneyValue(record?.purchasePriceMinor)}
              min={0}
              name="purchasePrice"
              step="0.01"
            />
          </FormField>
        </FormGrid>
      </FormSection>

      <FormSection
        description="Счётчики реестра. Они не создают производственные события или журнал съёмов."
        title="Ресурс"
      >
        <FormGrid columns={2}>
          <FormField
            description="Паспортный предел использования матрицы."
            id="tool-maxShots"
            label="Максимальный ресурс, съёмов"
            name="maxShots"
            required
          >
            <NumberInput
              defaultValue={record?.maxShots ?? 1}
              min={1}
              name="maxShots"
              required
              step={1}
            />
          </FormField>
          <FormField
            description={record
              ? 'Увеличивайте счётчик через «+ Съёмы», чтобы каждое изменение осталось в истории.'
              : 'Начальное накопленное значение при постановке матрицы на учёт.'}
            id="tool-currentShots"
            label="Текущие съёмы"
            name="currentShots"
            required
          >
            <NumberInput
              defaultValue={record?.currentShots ?? 0}
              min={0}
              name="currentShots"
              readOnly={Boolean(record)}
              required
              step={1}
            />
          </FormField>
          <FormField
            description="Рекомендуемый шаг между обслуживаниями."
            id="tool-serviceInterval"
            label="Интервал обслуживания"
            name="serviceInterval"
            optional
          >
            <NumberInput
              defaultValue={record?.serviceInterval ?? ''}
              min={1}
              name="serviceInterval"
              step={1}
            />
          </FormField>
          <FormField
            description="Абсолютное значение счётчика, при котором запланировано следующее ТО."
            id="tool-nextServiceAtShots"
            label="Следующее ТО на съёме"
            name="nextServiceAtShots"
            optional
          >
            <NumberInput
              defaultValue={record?.nextServiceAtShots ?? ''}
              min={0}
              name="nextServiceAtShots"
              step={1}
            />
          </FormField>
        </FormGrid>
      </FormSection>

      <FormSection title="Заметки">
        <FormField id="tool-notes" label="Внутренние заметки" name="notes" optional>
          <Textarea defaultValue={record?.notes ?? ''} name="notes" rows={5} />
        </FormField>
      </FormSection>

      {!readonly ? (
        <StickyFormActions
          cancel={<Link className="ui-button ui-button--quiet" href="/control/tooling">К реестру</Link>}
        />
      ) : null}
    </Form>
  );
}
