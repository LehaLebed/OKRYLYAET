import Link from 'next/link';
import { listProductsForWorkspace } from '@okrylyaet/db/product-workspace';

export default async function ProductsControlPage() { const products = await listProductsForWorkspace(); return <main className="hero"><p className="eyebrow">КАТАЛОГ</p><h1>Товары</h1><div className="product-workspace__list">{products.map((product) => <Link href={`/control/products/${product.id}`} key={product.id}><strong>{product.publicName}</strong><span>{product.publicationStatus === 'published' ? 'Опубликован' : 'Черновик'}</span><span>Открыть workspace →</span></Link>)}</div></main>; }
