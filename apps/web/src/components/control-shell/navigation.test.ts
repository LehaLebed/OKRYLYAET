import { describe, expect, it } from 'vitest';

import { controlRouteMeta, isControlLinkActive } from './navigation';

describe('control navigation', () => {
  it('keeps a product workspace nested under catalog and products', () => {
    expect(controlRouteMeta('/control/products/product-123').breadcrumbs.map((item) => item.label)).toEqual(['Каталог', 'Товары', 'Товар']);
  });

  it('keeps configuration nested under its product workspace', () => {
    expect(controlRouteMeta('/control/products/product-123/configuration').breadcrumbs.map((item) => item.label)).toEqual(['Каталог', 'Товары', 'Товар', 'Конфигурация']);
  });

  it('does not mark the dashboard active for every control route', () => {
    expect(isControlLinkActive('/control/products', '/control')).toBe(false);
  });

  it('keeps tooling records in a dedicated workspace', () => {
    expect(controlRouteMeta('/control/tooling/tool-123').breadcrumbs.map((item) => item.label)).toEqual(['Матрицы', 'Матрица']);
    expect(isControlLinkActive('/control/tooling/tool-123', '/control/tooling')).toBe(true);
  });

  it('labels the tooling creation route before the dynamic record route', () => {
    expect(controlRouteMeta('/control/tooling/new')).toEqual({
      title: 'Новая матрица',
      breadcrumbs: [
        { label: 'Матрицы', href: '/control/tooling' },
        { label: 'Новая матрица' },
      ],
    });
  });
});
