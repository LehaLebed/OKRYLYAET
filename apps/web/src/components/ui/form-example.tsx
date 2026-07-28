'use client';

import { Form, FormGrid, FormSection, StickyFormActions } from './form';
import {
  EmailInput,
  FilePicker,
  Input,
  MoneyInput,
  MultiSelect,
  NumberInput,
  PhoneInput,
  RadioGroup,
  SearchSelect,
  UrlInput,
} from './form-controls';
import { FormField } from './form-field';

export function FormArchitectureExample() {
  return (
    <Form action={async () => undefined} className="ds-form">
      <FormSection
        description="Поля используют общий snapshot, validation и submit lifecycle."
        title="Основные данные"
      >
        <FormGrid columns={2}>
          <FormField
            description="Показывается пользователям."
            id="example-name"
            label="Название"
            name="name"
            required
          >
            <Input defaultValue="Крыло переднее" name="name" required />
          </FormField>
          <FormField id="example-price" label="Базовая цена" name="price">
            <MoneyInput defaultValue="14000" name="price" />
          </FormField>
          <FormField id="example-quantity" label="Количество" name="quantity">
            <NumberInput defaultValue="1" name="quantity" />
          </FormField>
          <FormField id="example-phone" label="Телефон" name="phone" optional>
            <PhoneInput name="phone" placeholder="+7 900 000-00-00" />
          </FormField>
          <FormField id="example-email" label="Email" name="email" optional>
            <EmailInput name="email" placeholder="name@example.ru" />
          </FormField>
          <FormField id="example-url" label="Ссылка" name="url" optional>
            <UrlInput name="url" placeholder="https://okrylyaet.ru/..." />
          </FormField>
        </FormGrid>
        <RadioGroup
          defaultValue="draft"
          label="Статус примера"
          name="publication"
          options={[
            { label: 'Черновик', value: 'draft' },
            { description: 'Демонстрационное сохранение.', label: 'Готов', value: 'ready' },
          ]}
        />
      </FormSection>

      <FormSection
        collapsible
        description="Нативные controls сохраняют доступность и keyboard behavior."
        title="Расширенные поля"
      >
        <FormGrid columns={2}>
          <FormField id="example-vehicle" label="Автомобили" name="vehicles">
            <MultiSelect name="vehicles">
              <option value="lc100">Land Cruiser 100</option>
              <option value="lc105">Land Cruiser 105</option>
              <option value="lx470">Lexus LX470</option>
            </MultiSelect>
          </FormField>
          <FormField id="example-search" label="Поиск автомобиля" name="vehicleSearch">
            <SearchSelect
              listId="vehicle-options"
              name="vehicleSearch"
              options={[
                { label: 'Land Cruiser 100', value: 'Toyota Land Cruiser 100' },
                { label: 'Safari Y60', value: 'Nissan Safari Y60' },
              ]}
              placeholder="Начните вводить"
            />
          </FormField>
          <FormField id="example-files" label="Документы" name="documents" optional>
            <FilePicker multiple name="documents" />
          </FormField>
        </FormGrid>
      </FormSection>

      <StickyFormActions />
    </Form>
  );
}
