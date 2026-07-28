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

export function nextServiceLabel(currentShots: number, nextServiceAtShots: number | null) {
  if (nextServiceAtShots === null) return 'Не задано';
  const remaining = nextServiceAtShots - currentShots;
  if (remaining < 0) return `Просрочено на ${Math.abs(remaining)}`;
  if (remaining === 0) return 'Требуется сейчас';
  return `через ${remaining}`;
}
