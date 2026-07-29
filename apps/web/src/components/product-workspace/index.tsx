'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { resolveProductWorkspace } from '@okrylyaet/db/product-workspace';

import {
  activateProductToolAction,
  saveProductContent,
} from '../../app/control/products/[productId]/actions';
import {
  calculateToolHealth,
  toolActivationAvailability,
  toolHealthLabels,
  toolHealthTone,
  toolStatusLabels,
  toolStatusTone,
  toolVariantSideLabel,
} from '../../modules/tooling/domain/tool';
import type {
  ProductToolingCompatibility,
} from '../../modules/tooling/application/tooling';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Form,
  FormSubmitButton,
  Input,
  ProductMediaFrame,
  Select,
  Textarea,
} from '../ui';
import { FormField } from '../ui/form-field';

type Workspace = NonNullable<Awaited<ReturnType<typeof resolveProductWorkspace>>>;
type Tab = 'overview' | 'content' | 'media' | 'configuration' | 'pricing' | 'tooling' | 'production' | 'publishing';

const tabs: Array<{ id: Tab; label: string; hint: string }> = [
  { id: 'overview', label: 'Обзор', hint: 'Статус и ключевые показатели' },
  { id: 'content', label: 'Контент', hint: 'Название, текст и SEO' },
  { id: 'media', label: 'Медиа', hint: 'Роли изображений товара' },
  { id: 'configuration', label: 'Конфигурация', hint: 'Сценарий покупателя' },
  { id: 'pricing', label: 'Цены', hint: 'Цены по складам' },
  { id: 'tooling', label: 'Матрицы', hint: 'Совместимость и активная версия' },
  { id: 'production', label: 'Производство', hint: 'Базовые операции' },
  { id: 'publishing', label: 'Публикация', hint: 'Статус каналов' },
];

const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });
const roleTitle: Record<string, string> = { MAIN_PRODUCT: 'Главное изделие', ON_VEHICLE: 'На автомобиле', WHITE_GELCOAT: 'Белый гелькоут', BLACK_GELCOAT: 'Чёрный гелькоут', INNER_STRUCTURE: 'Внутренняя структура', FIBERGLASS: 'Стеклопластик', REINFORCEMENT: 'Усиление', MOUNTING_HOLES: 'Монтажные отверстия', ANTENNA_OPENING: 'Отверстие под антенну', SIDE_REPEATER: 'Повторитель поворота', MIRROR_INSERT: 'Закладная зеркала', PACKAGING: 'Упаковка', PAIR: 'Комплект', VIDEO: 'Видео', '360_VIEW': '360°' };

export function ProductWorkspace({
  activationKeys,
  tooling,
  workspace,
}: {
  activationKeys: Record<string, string>;
  tooling: ProductToolingCompatibility;
  workspace: Workspace;
}) {
  const [tab, setTab] = useState<Tab>('overview');
  const availability = workspace.inventory.onHand - workspace.inventory.reserved;
  const basePrice = workspace.prices[0]?.amountMinor ?? null;
  // The workspace read model currently exposes prices for physical variants only.
  // Do not infer a commercial-bundle price from those records.
  const bundleValue = workspace.bundles.length ? 'Есть' : '—';
  const leadTime = workspace.item.defaultLeadTimeMinDays && workspace.item.defaultLeadTimeMaxDays ? `${workspace.item.defaultLeadTimeMinDays}–${workspace.item.defaultLeadTimeMaxDays} дней` : 'Уточнить';
  const activeTab = tabs.find((item) => item.id === tab)!;

  return <main className="product-workspace">
    <header className="product-workspace__header">
      <ProductMediaFrame alt={`Изображение: ${workspace.item.publicName}`} label="Основное медиа" mediaAvailable={workspace.media.length > 0} />
      <div className="product-workspace__identity">
        <div className="product-workspace__identity-top"><p className="eyebrow">PRODUCT WORKSPACE</p></div>
        <h1>{workspace.item.publicName}</h1>
        <div className="product-workspace__metadata"><Badge tone={workspace.item.publicationStatus === 'published' ? 'success' : 'warning'}>{workspace.item.publicationStatus === 'published' ? 'Опубликован' : 'Черновик'}</Badge><span>{workspace.variants.map((variant) => variant.sku).join(' · ')}</span><span>{availability > 0 ? `В наличии: ${availability}` : 'Под заказ'}</span><span>{leadTime}</span></div>
        <div className="product-workspace__action-row"><strong>{basePrice === null ? 'Цена не задана' : money.format(basePrice / 100)}</strong><div className="actions"><Button onClick={() => setTab('content')} type="button">Редактировать</Button><Button onClick={() => setTab('configuration')} type="button" variant="secondary">Конфигурация</Button></div></div>
      </div>
    </header>

    <section aria-label="Ключевые показатели" className="product-workspace__kpis">
      <Kpi label="Наличие" value={availability > 0 ? `${availability} шт.` : 'Под заказ'} detail={`На складе ${workspace.inventory.onHand}`} />
      <Kpi label="Базовая цена" value={basePrice === null ? 'Не задана' : money.format(basePrice / 100)} detail="Активная цена" />
      <Kpi label="Комплект" value={bundleValue} detail={workspace.bundles.length ? 'Коммерческое предложение' : 'Не создан'} />
      <Kpi label="Срок" value={leadTime} detail="Стандартное изготовление" />
      <Kpi label="Публикация" value="Website" detail={workspace.item.publicationStatus === 'published' ? 'Опубликован' : 'Не опубликован'} />
    </section>

    <div className="product-workspace__body">
      <nav aria-label="Разделы товара" className="product-workspace__nav">{tabs.map((item) => <button aria-current={tab === item.id ? 'page' : undefined} key={item.id} onClick={() => setTab(item.id)} type="button"><span>{item.label}</span><small>{item.hint}</small></button>)}</nav>
      <section className="product-workspace__panel" key={tab} aria-labelledby="workspace-section-title">
        <div className="product-workspace__panel-title"><div><p className="eyebrow">{activeTab.label}</p><h2 id="workspace-section-title">{activeTab.hint}</h2></div>{tab === 'configuration' ? <Link className="ui-button ui-button--secondary" href={`/control/products/${workspace.item.id}/configuration`}>Открыть редактор</Link> : null}</div>
        {tab === 'overview' ? <Overview availability={availability} basePrice={basePrice} workspace={workspace} /> : null}
        {tab === 'content' ? <Content productId={workspace.item.id} workspace={workspace} /> : null}
        {tab === 'media' ? <Media workspace={workspace} /> : null}
        {tab === 'configuration' ? <Configuration workspace={workspace} /> : null}
        {tab === 'pricing' ? <Pricing workspace={workspace} /> : null}
        {tab === 'tooling' ? (
          <Tooling
            activationKeys={activationKeys}
            productId={workspace.item.id}
            tooling={tooling}
          />
        ) : null}
        {tab === 'production' ? <Production workspace={workspace} /> : null}
        {tab === 'publishing' ? <Publishing workspace={workspace} /> : null}
      </section>
    </div>
  </main>;
}

function Kpi({ detail, label, value }: { detail: string; label: string; value: string }) { return <div className="product-workspace__kpi"><span>{label}</span><strong>{value}</strong><small>{detail}</small></div>; }

function Overview({ availability, basePrice, workspace }: { availability: number; basePrice: number | null; workspace: Workspace }) {
  return <div className="product-workspace__overview"><Card className="product-workspace__overview-primary"><p className="eyebrow">СОСТОЯНИЕ ТОВАРА</p><h3>{workspace.item.publicationStatus === 'published' ? 'Товар опубликован и доступен для проверки.' : 'Товар ещё не опубликован.'}</h3><p>Остаток: {availability > 0 ? `${availability} единицы доступны к продаже.` : 'готового остатка нет.'} Базовая цена: {basePrice === null ? 'не задана.' : money.format(basePrice / 100)}.</p></Card><div className="product-workspace__overview-list"><div><span>Варианты</span><strong>{workspace.variants.map((variant) => variant.side === 'left' ? 'Левое' : 'Правое').join(' · ')}</strong></div><div><span>Медиа</span><strong>{workspace.media.length ? `${workspace.media.length} назначено` : 'Не назначены'}</strong></div><div><span>Конфигурация</span><strong>{workspace.groups.length ? `${workspace.groups.length} группы` : 'Не собрана'}</strong></div><div><span>Последнее изменение</span><strong>{new Intl.DateTimeFormat('ru-RU', { dateStyle: 'medium' }).format(workspace.item.updatedAt)}</strong></div></div></div>;
}

function Content({ productId, workspace }: { productId: string; workspace: Workspace }) { return <form action={saveProductContent.bind(null, productId)} className="product-workspace__content"><div className="product-workspace__form-grid"><Field label="Полное название"><Input defaultValue={workspace.item.publicName} name="publicName" required /></Field><Field label="Краткое описание"><Textarea defaultValue={workspace.item.shortDescription ?? ''} name="shortDescription" /></Field><Field label="Описание для покупателя"><Textarea defaultValue={workspace.item.fullDescription ?? ''} name="fullDescription" /></Field><Field label="SEO title"><Input defaultValue={workspace.item.seoTitle ?? ''} name="seoTitle" /></Field><Field label="SEO description"><Textarea defaultValue={workspace.item.seoDescription ?? ''} name="seoDescription" /></Field><Field label="Текст о совместимости"><Textarea defaultValue={workspace.item.compatibilityText ?? ''} name="compatibilityText" /></Field><Field label="FAQ"><Textarea defaultValue={workspace.item.faqContent ?? ''} name="faqContent" /></Field></div><Button type="submit">Сохранить изменения</Button></form>; }

function Media({ workspace }: { workspace: Workspace }) { return <div className="product-workspace__media">{workspace.media.length ? <div className="product-workspace__asset-grid">{workspace.media.map((media, index) => <article className={`product-workspace__asset${index === 0 ? ' is-primary' : ''}`} key={`${media.id}-${media.role}-${index}`}><ProductMediaFrame alt={media.fileName ?? 'Медиа товара'} label={roleTitle[media.role] ?? media.role} mediaAvailable /><div className="product-workspace__asset-meta"><div><p>{roleTitle[media.role] ?? media.role}</p><small>{media.fileName ?? 'Файл без имени'}</small></div><Badge tone={index === 0 ? 'info' : 'neutral'}>{index === 0 ? 'Основное' : media.mediaType}</Badge></div></article>)}</div> : <EmptyState title="Медиа пока не назначены" description="Назначьте главное изображение товара, затем добавляйте фото результата и процесса." />}</div>; }

function Configuration({ workspace }: { workspace: Workspace }) { return workspace.groups.length ? <div className="product-workspace__compact-list">{workspace.groups.map((group, index) => <article key={group.id}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{group.title}</strong><small>{group.presentation}</small></div><Badge tone={group.active ? 'success' : 'neutral'}>{group.active ? 'Активна' : 'Скрыта'}</Badge></article>)}</div> : <EmptyState title="Сценарий не собран" description="Создайте группы в редакторе конфигурации." />; }
function Pricing({ workspace }: { workspace: Workspace }) { return <div className="product-workspace__compact-list">{workspace.prices.map((price, index) => <article key={`${price.sellableId}-${index}`}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{price.warehouseName}</strong><small>Активная цена</small></div><strong>{money.format(price.amountMinor / 100)}</strong></article>)}</div>; }
function Tooling({
  activationKeys,
  productId,
  tooling,
}: {
  activationKeys: Record<string, string>;
  productId: string;
  tooling: ProductToolingCompatibility;
}) {
  if (!tooling.length) {
    return (
      <EmptyState
        description="У изделия пока нет физических вариантов для связи с матрицами."
        title="Изделия не найдены"
      />
    );
  }

  return (
    <div className="product-tooling">
      {tooling.map((variant) => {
        const activeTool = variant.tools.find((tool) => tool.active);
        const candidates = variant.tools.filter((tool) => !tool.active);
        const availableCandidates = candidates.filter(
          (tool) => toolActivationAvailability(tool.status).available,
        );
        return (
          <Card className="product-tooling__variant" key={variant.id}>
            <header>
              <div>
                <p className="eyebrow">{toolVariantSideLabel(variant.side)}</p>
                <h3>{variant.sku}</h3>
              </div>
              <Badge tone={activeTool ? 'success' : 'warning'}>
                {activeTool ? 'Активная матрица назначена' : 'Нет активной матрицы'}
              </Badge>
            </header>

            {variant.tools.length ? (
              <div className="product-tooling__list">
                {variant.tools.map((toolRecord) => {
                  const health = calculateToolHealth(toolRecord);
                  return (
                    <article className={toolRecord.active ? 'is-active' : undefined} key={toolRecord.toolId}>
                      <div>
                        <Link href={`/control/tooling/${toolRecord.toolId}`}>
                          {toolRecord.name} · v{toolRecord.version}
                        </Link>
                        <small>{toolRecord.internalNumber}</small>
                      </div>
                      <div className="product-tooling__badges">
                        {toolRecord.active ? <Badge tone="success">Активна</Badge> : <Badge tone="neutral">Неактивна</Badge>}
                        <Badge tone={toolStatusTone(toolRecord.status)}>
                          {toolStatusLabels[toolRecord.status]}
                        </Badge>
                        <Badge tone={toolHealthTone(health)}>{toolHealthLabels[health]}</Badge>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <p>Связанные матрицы не назначены.</p>
            )}

            {availableCandidates.length ? (
              <Form
                action={activateProductToolAction.bind(null, productId)}
                className="product-tooling__replacement"
                warnOnDiscard={false}
              >
                <input
                  name="idempotencyKey"
                  type="hidden"
                  value={activationKeys[variant.id] ?? ''}
                />
                <input name="productVariantId" type="hidden" value={variant.id} />
                <FormField
                  description="Переключение деактивирует прежнюю матрицу и сохраняет обе записи в истории."
                  id={`replacementToolId-${variant.id}`}
                  label={activeTool ? 'Новая активная матрица' : 'Активная матрица'}
                  name="replacementToolId"
                  required
                >
                  <Select name="replacementToolId" required>
                    <option value="">Выберите матрицу</option>
                    {availableCandidates.map((candidate) => (
                      <option key={candidate.toolId} value={candidate.toolId}>
                        {candidate.name} · v{candidate.version}
                      </option>
                    ))}
                  </Select>
                </FormField>
                <FormSubmitButton>
                  {activeTool ? 'Заменить матрицу' : 'Активировать матрицу'}
                </FormSubmitButton>
              </Form>
            ) : candidates.length ? (
              <p className="product-workspace__muted">
                Заменить матрицу сейчас нельзя: связанные версии находятся в ремонте или архиве.
              </p>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
function Production({ workspace }: { workspace: Workspace }) { return <Card><p className="eyebrow">ОПЕРАЦИИ</p><h3>Базовый маршрут</h3>{workspace.operations.length ? <ol>{workspace.operations.map((operation) => <li key={`${operation.sortOrder}-${operation.title}`}>{operation.title}</li>)}</ol> : <p>Операции не назначены.</p>}</Card>; }
function Publishing({ workspace }: { workspace: Workspace }) { return <div className="product-workspace__compact-list">{['Website', 'FarPost', 'Avito', 'Japancar'].map((channel, index) => <article key={channel}><span>{String(index + 1).padStart(2, '0')}</span><div><strong>{channel}</strong><small>{channel === 'Website' ? 'Основной канал' : 'Канал продаж'}</small></div><Badge tone={channel === 'Website' && workspace.item.publicationStatus === 'published' ? 'success' : 'neutral'}>{channel === 'Website' && workspace.item.publicationStatus === 'published' ? 'Опубликован' : 'Не подключён'}</Badge></article>)}</div>; }
