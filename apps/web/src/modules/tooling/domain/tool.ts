export const toolStatusValues = [
  'draft',
  'production',
  'maintenance',
  'repair',
  'retired',
  'archived',
] as const;

export type ToolStatus = (typeof toolStatusValues)[number];
export type ActiveToolStatus = Exclude<ToolStatus, 'archived'>;
export type ToolResourceTone = 'healthy' | 'warning' | 'critical';
export type ToolHealthState =
  | 'normal'
  | 'service_soon'
  | 'service_due'
  | 'resource_exhausted';

export const toolMaintenanceTypeValues = [
  'scheduled_maintenance',
  'repair',
  'polishing',
  'cleaning',
  'diagnostics',
] as const;

export type ToolMaintenanceType = (typeof toolMaintenanceTypeValues)[number];
export type ToolLifecycleEventType =
  | ToolMaintenanceType
  | 'shot_increment'
  | 'created'
  | 'activated'
  | 'replaced'
  | 'archived';

export const toolLifecycleEventLabels: Record<ToolLifecycleEventType, string> = {
  activated: 'Активация',
  archived: 'Архивация',
  cleaning: 'Очистка',
  created: 'Создание',
  diagnostics: 'Диагностика',
  polishing: 'Полировка',
  repair: 'Ремонт',
  replaced: 'Замена',
  scheduled_maintenance: 'Плановое ТО',
  shot_increment: 'Съёмы',
};

export const toolHealthLabels: Record<ToolHealthState, string> = {
  normal: 'Норма',
  resource_exhausted: 'Ресурс исчерпан',
  service_due: 'Требуется ТО',
  service_soon: 'Скоро ТО',
};

export const toolStatusLabels: Record<ToolStatus, string> = {
  archived: 'Архив',
  draft: 'Черновик',
  maintenance: 'Обслуживание',
  production: 'В работе',
  repair: 'Ремонт',
  retired: 'Выведена',
};

export function toolStatusTone(status: ToolStatus) {
  if (status === 'production') return 'success' as const;
  if (status === 'maintenance') return 'warning' as const;
  if (status === 'repair') return 'danger' as const;
  return 'neutral' as const;
}

export function calculateToolResource(currentShots: number, maxShots: number) {
  const remainingShots = maxShots - currentShots;
  const remainingPercent = Math.round((remainingShots / maxShots) * 100);
  const usedPercent = Math.min(100, Math.max(0, Math.round((currentShots / maxShots) * 100)));
  const tone: ToolResourceTone =
    remainingShots <= 0 ? 'critical' : remainingPercent < 20 ? 'warning' : 'healthy';

  return { remainingPercent, remainingShots, tone, usedPercent };
}

export function isToolServiceDue(
  currentShots: number,
  nextServiceAtShots: number | null,
) {
  return nextServiceAtShots !== null && currentShots >= nextServiceAtShots;
}

export function calculateToolHealth({
  currentShots,
  maxShots,
  nextServiceAtShots,
  serviceInterval,
}: {
  currentShots: number;
  maxShots: number;
  nextServiceAtShots: number | null;
  serviceInterval: number | null;
}): ToolHealthState {
  if (currentShots >= maxShots) return 'resource_exhausted';
  if (isToolServiceDue(currentShots, nextServiceAtShots)) return 'service_due';

  if (
    nextServiceAtShots !== null &&
    serviceInterval !== null &&
    nextServiceAtShots - currentShots <= Math.ceil(serviceInterval * 0.2)
  ) {
    return 'service_soon';
  }

  return 'normal';
}

export function toolHealthTone(state: ToolHealthState) {
  if (state === 'normal') return 'success' as const;
  if (state === 'service_soon') return 'warning' as const;
  return 'danger' as const;
}

export function toolUseAvailability({
  health,
  status,
}: {
  health: ToolHealthState;
  status: ToolStatus;
}) {
  if (status === 'archived' || status === 'retired') {
    return { available: false, reason: 'Матрица выведена из доступного реестра.' };
  }
  if (status === 'repair') {
    return { available: false, reason: 'Матрица отмечена как находящаяся в ремонте.' };
  }
  if (health === 'service_due') {
    return { available: false, reason: 'Достигнут порог планового обслуживания.' };
  }
  if (health === 'resource_exhausted') {
    return { available: false, reason: 'Паспортный ресурс матрицы исчерпан.' };
  }
  return { available: true, reason: null };
}

export function toolActivationAvailability(status: ToolStatus) {
  if (status === 'archived') {
    return { available: false, reason: 'Архивную матрицу нельзя активировать.' };
  }
  if (status === 'repair') {
    return { available: false, reason: 'Матрицу в ремонте нельзя активировать.' };
  }
  return { available: true, reason: null };
}

export function toolVariantSideLabel(side: string) {
  if (side === 'left') return 'Левое';
  if (side === 'right') return 'Правое';
  return 'Без стороны';
}

export function nextServiceLabel(currentShots: number, nextServiceAtShots: number | null) {
  if (nextServiceAtShots === null) return 'Не задано';
  const remaining = nextServiceAtShots - currentShots;
  if (remaining < 0) return `Просрочено на ${Math.abs(remaining)}`;
  if (remaining === 0) return 'Требуется сейчас';
  return `через ${remaining}`;
}
