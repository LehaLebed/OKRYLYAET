import { and, eq, isNull } from 'drizzle-orm';

import { database } from './client';
import { productionJob, productionJobEvent, productionJobQualityInspection, productionStageTransition } from './schema';

export async function executeProductionCommand(input: { jobId: string; transitionId: string; actorSubject?: string | null; note?: string; source?: 'BOARD' | 'JOB_WORKSPACE' }) {
  return database().transaction(async (tx) => {
    const [job] = await tx.select({ id: productionJob.id, stageId: productionJob.currentStageDefinitionId }).from(productionJob).where(eq(productionJob.id, input.jobId)).limit(1);
    if (!job) throw new Error('Производственное задание не найдено.');
    const [transition] = await tx.select().from(productionStageTransition).where(and(eq(productionStageTransition.id, input.transitionId), eq(productionStageTransition.fromStageDefinitionId, job.stageId), eq(productionStageTransition.active, true), isNull(productionStageTransition.archivedAt))).limit(1);
    if (!transition) throw new Error('Этот переход больше недоступен для текущей стадии.');
    if (transition.requiresNote && !input.note?.trim()) throw new Error('Для возврата из QC укажите причину.');
    const completed = transition.commandCode === 'COMPLETE_PRODUCTION';
    await tx.update(productionJob).set({ currentStageDefinitionId: transition.toStageDefinitionId, completedAt: completed ? new Date() : null, updatedAt: new Date() }).where(eq(productionJob.id, job.id));
    await tx.insert(productionJobEvent).values({ productionJobId: job.id, eventType: completed ? 'completed' : 'stage_changed', previousStageDefinitionId: job.stageId, nextStageDefinitionId: transition.toStageDefinitionId, actorSubject: input.actorSubject ?? null, payload: { commandCode: transition.commandCode, commandLabel: transition.commandLabel, note: input.note?.trim() || null, source: input.source ?? 'JOB_WORKSPACE' } });
    if (transition.commandCode === 'QC_PASSED' || transition.commandCode === 'QC_FAILED') await tx.insert(productionJobQualityInspection).values({ productionJobId: job.id, result: transition.commandCode === 'QC_PASSED' ? 'approved' : 'rework_required', inspectorSubject: input.actorSubject ?? null, inspectedAt: new Date(), comment: input.note?.trim() || null });
    return { nextStageDefinitionId: transition.toStageDefinitionId, commandCode: transition.commandCode };
  });
}
