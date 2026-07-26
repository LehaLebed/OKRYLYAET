'use server';

import { revalidatePath } from 'next/cache';

import { attachStudioOption, createStudioGroup, createStudioOption, publishStudioScenario, reorderStudioGroups, saveStudioEffect, saveStudioOperationMapping, saveStudioRule } from '@okrylyaet/db/configuration-studio';

const string = (formData: FormData, key: string) => String(formData.get(key) ?? '').trim();

function refresh(productId: string) {
  revalidatePath('/control/configurations');
  revalidatePath(`/control/products/${productId}`);
  revalidatePath(`/control/products/${productId}/configuration`);
}

export async function createStudioGroupAction(formData: FormData) {
  const productId = string(formData, 'productId');
  await createStudioGroup({ productId, customerTitle: string(formData, 'customerTitle'), customerDescription: string(formData, 'customerDescription') || null, internalDescription: string(formData, 'internalDescription') || null, presentationType: string(formData, 'presentationType'), displayScope: string(formData, 'displayScope'), required: formData.get('required') === 'on' });
  refresh(productId);
}
export async function createStudioOptionAction(formData: FormData) {
  await createStudioOption({ code: string(formData, 'code').toUpperCase(), customerName: string(formData, 'customerName'), productionName: string(formData, 'productionName'), description: string(formData, 'description') || null, helpText: string(formData, 'helpText') || null, inputType: string(formData, 'inputType'), choiceName: string(formData, 'choiceName'), choiceProductionName: string(formData, 'choiceProductionName') });
  revalidatePath('/control/configurations');
}
export async function attachStudioOptionAction(formData: FormData) { const productId = string(formData, 'productId'); await attachStudioOption({ productId, groupId: string(formData, 'groupId'), optionId: string(formData, 'optionId') }); refresh(productId); }
export async function saveStudioEffectAction(formData: FormData) { const productId = string(formData, 'productId'); await saveStudioEffect({ assignmentId: string(formData, 'assignmentId'), choiceId: string(formData, 'choiceId'), effectType: string(formData, 'effectType'), amountMinor: Math.round(Number(formData.get('amountRub') ?? 0) * 100), percentageBasisPoints: formData.get('percentageBasisPoints') ? Math.round(Number(formData.get('percentageBasisPoints')) * 100) : null }); refresh(productId); }
export async function saveStudioRuleAction(formData: FormData) { const productId = string(formData, 'productId'); await saveStudioRule({ assignmentId: string(formData, 'assignmentId'), effect: string(formData, 'effect'), subjectVariantSide: string(formData, 'subjectVariantSide') }); refresh(productId); }
export async function saveStudioOperationAction(formData: FormData) { const productId = string(formData, 'productId'); await saveStudioOperationMapping({ assignmentId: string(formData, 'assignmentId'), choiceId: string(formData, 'choiceId'), operationId: string(formData, 'operationId'), appliesScope: string(formData, 'appliesScope'), irreversibleOnCompletion: formData.get('irreversibleOnCompletion') === 'on' }); refresh(productId); }
export async function publishStudioScenarioAction(productId: string, publish: boolean) { await publishStudioScenario(productId, publish); refresh(productId); }
export async function reorderStudioGroupsAction(productId: string, scenarioId: string, ids: string[]) { await reorderStudioGroups({ scenarioId, ids }); refresh(productId); }
