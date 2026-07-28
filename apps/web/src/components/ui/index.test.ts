import { describe, expect, it } from 'vitest';

import { statusBadgePresentation } from './index';

describe('shared UI status language', () => {
  it('keeps publication statuses explicit and accessible', () => {
    expect(statusBadgePresentation('draft')).toEqual({ label: 'Черновик', tone: 'warning' });
    expect(statusBadgePresentation('published')).toEqual({ label: 'Опубликован', tone: 'success' });
    expect(statusBadgePresentation('archived')).toEqual({ label: 'Архив', tone: 'neutral' });
  });

  it('uses a distinct danger treatment for errors', () => {
    expect(statusBadgePresentation('error')).toEqual({ label: 'Ошибка', tone: 'danger' });
  });
});
