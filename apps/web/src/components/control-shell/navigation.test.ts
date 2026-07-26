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

  it('keeps a production job nested under the production board', () => {
    expect(controlRouteMeta('/control/production/jobs/job-123').breadcrumbs.map((item) => item.label)).toEqual(['Производство', 'Задание']);
  });

  it('keeps customer workspaces and orders reachable through the common shell', () => {
    expect(controlRouteMeta('/control/customers/customer-123').breadcrumbs.map((item) => item.label)).toEqual(['Клиенты', 'Карточка клиента']);
    expect(controlRouteMeta('/control/orders').breadcrumbs.map((item) => item.label)).toEqual(['Клиенты', 'Заказы']);
  });
});
