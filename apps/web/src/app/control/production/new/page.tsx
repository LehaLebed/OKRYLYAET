import Link from 'next/link';

import {
  ProductionJobForm,
  productionRegistry,
} from '../../../../modules/production';
import { createProductionJobAction } from '../actions';

export default async function NewProductionJobPage() {
  const selections = await productionRegistry.listToolSelections();

  return (
    <main className="production-editor">
      <header className="production-page__intro">
        <div>
          <p className="eyebrow">PRODUCTION · НОВОЕ ЗАДАНИЕ</p>
          <h1>Новое производственное задание</h1>
          <p>Выберите изделие, его активную матрицу и объём выпуска.</p>
        </div>
        <Link className="ui-button ui-button--quiet" href="/control/production">
          К реестру
        </Link>
      </header>
      <ProductionJobForm action={createProductionJobAction} selections={selections} />
    </main>
  );
}
