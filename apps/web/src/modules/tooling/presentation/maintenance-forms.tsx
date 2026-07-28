'use client';

import {
  DatePicker,
  Form,
  FormField,
  FormGrid,
  FormSection,
  FormSubmitButton,
  Input,
  NumberInput,
  Select,
  StickyFormActions,
  Textarea,
  type FormAction,
} from '../../../components/ui';
import {
  toolLifecycleEventLabels,
  toolMaintenanceTypeValues,
} from '../domain/tool';

export function ShotIncrementForm({
  action,
  idempotencyKey,
}: {
  action: FormAction;
  idempotencyKey: string;
}) {
  return (
    <Form action={action} className="tooling-shot-form" warnOnDiscard={false}>
      <input name="idempotencyKey" type="hidden" value={idempotencyKey} />
      <FormField
        description="Добавляется к текущему счётчику и сохраняется отдельным событием истории."
        id="tool-shot-quantity"
        label="Количество съёмов"
        name="quantity"
        required
      >
        <NumberInput defaultValue={1} min={1} name="quantity" required step={1} />
      </FormField>
      <FormSubmitButton>+ Съёмы</FormSubmitButton>
    </Form>
  );
}

export function MaintenanceEventForm({
  action,
  currentShots,
  idempotencyKey,
  today,
}: {
  action: FormAction;
  currentShots: number;
  idempotencyKey: string;
  today: string;
}) {
  return (
    <Form action={action} className="tooling-maintenance-form">
      <input name="idempotencyKey" type="hidden" value={idempotencyKey} />
      <FormSection
        description="Событие фиксируется в неизменяемой истории. Только плановое ТО переносит следующий сервисный порог."
        title="Добавить обслуживание"
      >
        <FormGrid columns={2}>
          <FormField id="tool-event-date" label="Дата" name="occurredOn" required>
            <DatePicker defaultValue={today} name="occurredOn" required />
          </FormField>
          <FormField id="tool-event-type" label="Тип" name="type" required>
            <Select defaultValue="scheduled_maintenance" name="type" required>
              {toolMaintenanceTypeValues.map((type) => (
                <option key={type} value={type}>{toolLifecycleEventLabels[type]}</option>
              ))}
            </Select>
          </FormField>
          <FormField
            description="Человек или команда, фактически выполнившие работу."
            id="tool-event-performer"
            label="Исполнитель"
            name="performedBy"
            required
          >
            <Input name="performedBy" required />
          </FormField>
          <FormField
            description="Значение счётчика на дату выполнения работы."
            id="tool-event-shot-count"
            label="Съёмов на момент обслуживания"
            name="shotCountAtEvent"
            required
          >
            <NumberInput
              defaultValue={currentShots}
              max={currentShots}
              min={0}
              name="shotCountAtEvent"
              required
              step={1}
            />
          </FormField>
          <FormField
            className="tooling-maintenance-form__comment"
            id="tool-event-comment"
            label="Комментарий"
            name="comment"
            optional
          >
            <Textarea name="comment" rows={4} />
          </FormField>
        </FormGrid>
      </FormSection>
      <StickyFormActions resetLabel="Очистить" saveLabel="Добавить событие" />
    </Form>
  );
}
