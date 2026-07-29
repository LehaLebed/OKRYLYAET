import {
  allowedProductionTransitions,
  calculateProductionProgress,
  canTransitionProductionJob,
  productionJobStatuses,
  transitionProductionJobLifecycle,
  type ProductionJobStatus,
} from '@okrylyaet/domain/production';

export {
  allowedProductionTransitions,
  calculateProductionProgress,
  canTransitionProductionJob,
  productionJobStatuses,
  transitionProductionJobLifecycle,
};
export type { ProductionJobStatus };

export const productionJobStatusLabels: Record<ProductionJobStatus, string> = {
  cancelled: 'Отменено',
  completed: 'Завершено',
  draft: 'Черновик',
  in_progress: 'В работе',
  paused: 'Приостановлено',
  ready: 'Готово к запуску',
};

export const productionJobStatusTone: Record<
  ProductionJobStatus,
  'danger' | 'info' | 'neutral' | 'success' | 'warning'
> = {
  cancelled: 'neutral',
  completed: 'success',
  draft: 'neutral',
  in_progress: 'info',
  paused: 'warning',
  ready: 'info',
};

export const productionTransitionLabels: Partial<
  Record<ProductionJobStatus, string>
> = {
  cancelled: 'Отменить задание',
  completed: 'Завершить',
  in_progress: 'Запустить',
  paused: 'Приостановить',
  ready: 'Подготовить к запуску',
};

export function productionVariantLabel({
  productName,
  side,
  sku,
}: {
  productName: string;
  side: string;
  sku: string;
}) {
  const sideLabel =
    side === 'left' ? 'левая сторона' : side === 'right' ? 'правая сторона' : side;
  return `${productName} · ${sideLabel} · ${sku}`;
}
