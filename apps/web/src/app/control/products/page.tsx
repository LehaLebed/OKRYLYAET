import Link from 'next/link';
import { listProductsForWorkspace } from '@okrylyaet/db/product-workspace';

import { Badge, EmptyState, Icon, PageHeader } from '../../../components/ui';

export default async function ProductsControlPage() {
  const products = await listProductsForWorkspace();
  return <main className="hero control-page">
    <PageHeader description="Все товары ведутся в едином рабочем пространстве: контент, конфигурация, цены и публикация остаются связанными." eyebrow="КАТАЛОГ" title="Товары" />
    {products.length ? <div className="control-object-list">{products.map((product) => <Link href={`/control/products/${product.id}`} key={product.id}><span className="control-object-list__icon"><Icon name="vehicle" /></span><div><strong>{product.publicName}</strong><small>Рабочее пространство товара</small></div><Badge tone={product.publicationStatus === 'published' ? 'success' : 'warning'}>{product.publicationStatus === 'published' ? 'Опубликован' : 'Черновик'}</Badge><span className="control-object-list__chevron"><Icon name="next" /></span></Link>)}</div> : <EmptyState action={<Link className="ui-button" href="/control/catalog">Открыть каталог</Link>} description="Когда первый товар будет создан, он появится здесь вместе со статусом публикации." title="Товаров пока нет" />}
  </main>;
}
