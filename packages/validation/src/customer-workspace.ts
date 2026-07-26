import { z } from 'zod';

const optionalText = z.string().trim().max(2_000).optional().transform((value) => value || undefined);
const phone = z.string().trim().min(5, 'Укажите телефон.').max(40);

export const customerInput = z.object({
  fullName: optionalText,
  phone,
  email: z.string().trim().email('Проверьте email.').max(254).optional().or(z.literal('')).transform((value) => value || undefined),
  city: optionalText,
  fulfillmentPreference: z.enum(['not_specified', 'pickup', 'shipping']).default('not_specified'),
  preferredTransportCompany: optionalText,
  messengerPreference: optionalText,
  notes: optionalText,
});

export const inquiryInput = z.object({
  customerId: z.string().uuid(),
  source: z.enum(['farpost', 'avito', 'website', 'phone', 'messenger', 'walk_in', 'manual']),
  context: z.string().trim().min(1, 'Опишите обращение.').max(10_000),
  vehicleBodyId: z.string().uuid().optional(),
  sellableItemId: z.string().uuid().optional(),
});

export const orderInput = z.object({
  customerId: z.string().uuid(),
  inquiryId: z.string().uuid().optional(),
  fulfillmentMethod: z.enum(['pickup', 'transport_company']),
  recipientName: optionalText,
  recipientPhone: phone,
  destinationCity: optionalText,
  transportCompany: optionalText,
  customerNotes: optionalText,
}).superRefine((value, context) => {
  if (value.fulfillmentMethod === 'transport_company') {
    for (const [field, label] of [['recipientName', 'Укажите получателя для отправки.'], ['destinationCity', 'Укажите город назначения.'], ['transportCompany', 'Укажите транспортную компанию.']] as const) {
      if (!value[field]) context.addIssue({ code: z.ZodIssueCode.custom, path: [field], message: label });
    }
  }
});

export const customerListQuery = z.object({ query: z.string().trim().max(120).optional() });
