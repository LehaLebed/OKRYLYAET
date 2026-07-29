import Link from 'next/link';

import { ToolForm, toolingRegistry } from '../../../../modules/tooling';
import { createToolAction } from '../actions';

export default async function NewToolPage() {
  const products = await toolingRegistry.listProducts();

  return (
    <main className="tooling-editor">
      <header className="tooling-editor__header">
        <div>
          <p className="eyebrow">TOOLING · НОВАЯ ЗАПИСЬ</p>
          <h1>Новая матрица</h1>
          <p>Создайте паспорт матрицы. Производственные и сервисные операции сюда не входят.</p>
        </div>
        <Link className="ui-button ui-button--quiet" href="/control/tooling">К реестру</Link>
      </header>
      <ToolForm
        action={createToolAction}
        lifecycleIdempotencyKey={crypto.randomUUID()}
        products={products}
      />
    </main>
  );
}
