'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';

import { createCustomer, createCustomerInquiry, createCustomerOrder, linkCustomerVehicle } from '@okrylyaet/db/customer-workspace';

const actor = 'control-development-user';
const optional = (value: FormDataEntryValue | null) => typeof value === 'string' && value.trim() ? value.trim() : undefined;

export async function createCustomerAction(formData: FormData) {
  const record = await createCustomer({
    fullName: optional(formData.get('fullName')), phone: formData.get('phone'), email: optional(formData.get('email')), city: optional(formData.get('city')),
    fulfillmentPreference: formData.get('fulfillmentPreference'), preferredTransportCompany: optional(formData.get('preferredTransportCompany')),
    messengerPreference: optional(formData.get('messengerPreference')), notes: optional(formData.get('notes')),
  }, actor);
  revalidatePath('/control/customers');
  redirect(`/control/customers/${record.id}`);
}

export async function createCustomerInquiryAction(formData: FormData) {
  const customerId = String(formData.get('customerId'));
  await createCustomerInquiry({ customerId, source: formData.get('source'), context: formData.get('context'), vehicleBodyId: optional(formData.get('vehicleBodyId')), sellableItemId: optional(formData.get('sellableItemId')) }, actor);
  revalidatePath(`/control/customers/${customerId}`);
}

export async function addCustomerVehicleAction(formData: FormData) {
  const customerId = String(formData.get('customerId'));
  await linkCustomerVehicle({ customerId, vehicleBodyId: String(formData.get('vehicleBodyId')), note: optional(formData.get('registrationNote')), primary: formData.get('primary') === 'on' });
  revalidatePath(`/control/customers/${customerId}`);
}

export async function createCustomerOrderAction(formData: FormData) {
  const customerId = String(formData.get('customerId'));
  await createCustomerOrder({ customerId, inquiryId: optional(formData.get('inquiryId')), fulfillmentMethod: formData.get('fulfillmentMethod'), recipientName: optional(formData.get('recipientName')), recipientPhone: formData.get('recipientPhone'), destinationCity: optional(formData.get('destinationCity')), transportCompany: optional(formData.get('transportCompany')), customerNotes: optional(formData.get('customerNotes')) }, actor);
  revalidatePath('/control/orders');
  revalidatePath(`/control/customers/${customerId}`);
}
