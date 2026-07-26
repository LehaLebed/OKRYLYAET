import Link from 'next/link';

export default async function OptionsControlPage() {
  return <main className="hero"><p className="eyebrow">КАТАЛОГ · FOUNDATION</p><h1>Опции подготовки</h1><p>Опции переиспользуются продуктами; они не являются SKU и не создают отдельный складской остаток.</p><section className="card"><h2>Development examples</h2><ul><li><Link href="/control/options/thickness">Толщина: стандартная / усиленная</Link></li><li>Монтажные отверстия</li><li>Отверстие под антенну — правило зависит от стороны</li><li>Тип молдинга — только один выбор</li></ul></section></main>;
}
