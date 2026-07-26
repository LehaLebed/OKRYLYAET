import { notFound } from 'next/navigation';

const developmentOptions: Record<string, { title: string; detail: string }> = { thickness: { title: 'Толщина', detail: 'Стандартное и усиленное исполнение — выбор подготовки для одной физической детали.' }, mounting_holes: { title: 'Монтажные отверстия', detail: 'Подготовительная операция, не новый вариант и не новый SKU.' } };

export default async function OptionControlPage({ params }: { params: Promise<{ optionId: string }> }) {
  const option = developmentOptions[(await params).optionId];
  if (!option) notFound();
  return <main className="hero"><p className="eyebrow">ОПЦИЯ · READ-ONLY FOUNDATION</p><h1>{option.title}</h1><p>{option.detail}</p><section className="card"><h2>Будущая редактура</h2><p>Названия, инструкции, правила применимости, эффекты цены/веса/срока и справочные медиа будут изменяться здесь после утверждения CRUD-операций.</p></section></main>;
}
