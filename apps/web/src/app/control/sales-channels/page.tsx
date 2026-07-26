import { resolveWarehouseSalesChannelPreview } from '@okrylyaet/db/catalog-read-model';
import { generateCsvExport, generateXmlExport } from '@okrylyaet/domain/sales-channels/exporters';

const channels = [
  { name: 'FarPost', capability: 'Экспорт и API — подключение не настроено' },
  { name: 'Avito', capability: 'Возможности требуют подтверждения для аккаунта' },
  { name: 'Japancar', capability: 'Экспорт и синхронизация — подключение не настроено' },
];

export default async function SalesChannelsPage() {
  const preview = await resolveWarehouseSalesChannelPreview('VVO-SALES');
  const records = preview?.records ?? [];
  const generated = [
    { name: 'FarPost CSV', result: generateCsvExport(records, 'farpost-development.csv') },
    { name: 'Generic XML', result: generateXmlExport(records, 'okrylyaet-development.xml') },
    { name: 'Avito mock projection', result: generateXmlExport(records, 'avito-mock.xml') },
    { name: 'Japancar mock projection', result: generateXmlExport(records, 'japancar-mock.xml') },
  ];

  return <main className="hero"><p className="eyebrow">ВНУТРЕННЯЯ СИСТЕМА · FOUNDATION</p><h1>Каналы продаж</h1><p>Каталог ОКРЫЛЯЕТ остаётся источником правды. Каналы получают только подготовленные проекции.</p><div className="vehicle-categories">{channels.map((channel) => <article key={channel.name}><h2>{channel.name}</h2><p>{channel.capability}</p><p>Статус: не подключён · опубликовано: — · ошибок: —</p></article>)}</div><section className="card"><h2>Предпросмотр development-экспорта</h2><p>Источник: {preview ? preview.warehouse.code : 'не найден'} · записей: {records.length}. Файлы создаются в памяти только для проверки формата и не публикуются.</p><div className="vehicle-categories">{generated.map((item) => <article key={item.name}><h3>{item.name}</h3><p>{item.result.filename} · {item.result.recordCount} записей · {item.result.contentType}</p></article>)}</div></section></main>;
}
