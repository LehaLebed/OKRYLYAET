'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  calculateConfiguration,
  type ConfigurableOption,
  type ConfigurationSelectionInput,
  validateConfiguration,
} from '@okrylyaet/domain/product-configuration';

import { Badge, Dialog, IconClose, IconInfo, IconButton, ProductMediaFrame, SummaryPanel } from '../ui';

type OptionMedia = { objectKey: string; altText: string; caption: string | null; presentationType: string };
type ConfiguratorOption = ConfigurableOption & {
  groupId: string | null;
  selectedResultLabel: string;
  description: string | null;
  defaultChoiceId: string | null;
  media: OptionMedia[];
};

export type ProductConfiguratorData = {
  productName: string;
  sku: string;
  side: 'left' | 'right' | 'none';
  warehouseName: string;
  basePriceMinor: number | null;
  estimatedGrossWeightGrams: number | null;
  leadTime: { minDays: number | null; maxDays: number | null };
  options: ConfiguratorOption[];
  groups: Array<{ id: string; code: string; title: string; description: string | null; presentationType: string; displayScope: string; sortOrder: number }>;
  showDevelopmentDiagnostics?: boolean;
};

const moneyFormatter = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 });

function money(amountMinor: number) {
  return moneyFormatter.format(amountMinor / 100);
}

function sideLabel(side: ProductConfiguratorData['side']) {
  return side === 'left' ? 'Левое крыло' : side === 'right' ? 'Правое крыло' : 'Деталь';
}

function initialSelections(options: ConfiguratorOption[], side: ProductConfiguratorData['side']): ConfigurationSelectionInput[] {
  const defaults = options.flatMap((option) => option.defaultChoiceId ? [{ assignmentId: option.assignmentId, choiceIds: [option.defaultChoiceId] }] : []);
  const initialValidation = validateConfiguration(options, defaults, { side });
  return defaults.filter((selection) => initialValidation.visibleAssignmentIds.includes(selection.assignmentId));
}

function selectionFor(selections: ConfigurationSelectionInput[], assignmentId: string) {
  return selections.find((selection) => selection.assignmentId === assignmentId)?.choiceIds ?? [];
}

function adjustmentLabel(amountMinor: number) {
  return amountMinor === 0 ? 'Включено' : `+${money(amountMinor)}`;
}

function leadTimeLabel(leadTime: ProductConfiguratorData['leadTime'], adjustmentDays: number, operationMinutes: number) {
  const min = leadTime.minDays === null ? null : leadTime.minDays + adjustmentDays;
  const max = leadTime.maxDays === null ? null : leadTime.maxDays + adjustmentDays;
  const days = min === null || max === null ? 'Уточним после выбора' : min === max ? `${min} дн.` : `${min}–${max} дн.`;
  return operationMinutes > 0 ? `${days} · дополнительная подготовка` : days;
}

function weightLabel(baseGrams: number | null, adjustmentGrams: number) {
  if (baseGrams === null) return 'Уточним перед отправкой';
  return `≈ ${((baseGrams + adjustmentGrams) / 1_000).toLocaleString('ru-RU', { maximumFractionDigits: 1 })} кг`;
}

function hasHelp(option: ConfiguratorOption) {
  return Boolean(option.description || option.media[0]?.caption || option.media.length);
}

function DevelopmentDiagnostic({ children, visible }: { children: string; visible: boolean | undefined }) {
  return visible ? <Badge className="product-config__diagnostic" tone="warning">{children}</Badge> : null;
}

function OptionMediaPreview({ option, compact = false }: { option: ConfiguratorOption; compact?: boolean }) {
  return <ProductMediaFrame alt={`Изображение для опции «${option.publicName}»`} className={compact ? 'product-config-option-media product-config-option-media--compact' : 'product-config-option-media'} mediaAvailable={option.media.length > 0} />;
}

function OptionHeading({ option, onOpenHelp, showDevelopmentDiagnostics }: { option: ConfiguratorOption; onOpenHelp: () => void; showDevelopmentDiagnostics?: boolean }) {
  const optionHasHelp = hasHelp(option);
  return <div className="product-config-option-heading">
    <div>
      <div className="product-config-option-heading__title"><h3>{option.publicName}</h3>{optionHasHelp ? <IconButton label={`Подробнее: ${option.publicName}`} onClick={onOpenHelp} type="button"><IconInfo /></IconButton> : null}</div>
      {option.description ? <p>{option.description}</p> : null}
      {!option.description ? <DevelopmentDiagnostic visible={showDevelopmentDiagnostics}>Нужно заполнить описание</DevelopmentDiagnostic> : null}
    </div>
  </div>;
}

function ChoiceCards({ option, selectedIds, onSelect }: { option: ConfiguratorOption; selectedIds: string[]; onSelect: (choiceId: string) => void }) {
  return <div className="product-config-choice-grid" data-input-type={option.inputType}>
    {option.choices.map((choice) => {
      const selected = selectedIds.includes(choice.id);
      const explanation = choice.shortExplanation ?? choice.detailedExplanation;
      return <label className={`product-config-choice${selected ? ' is-selected' : ''}`} key={choice.id}>
        <input checked={selected} name={option.assignmentId} onChange={() => onSelect(choice.id)} type={option.inputType === 'multiple_choice' ? 'checkbox' : 'radio'} />
        <span className="product-config-choice__content"><strong>{choice.publicName}</strong>{explanation ? <small>{explanation}</small> : null}</span>
        <b className={choice.priceAdjustmentMinor ? 'is-price' : undefined}>{adjustmentLabel(choice.priceAdjustmentMinor ?? 0)}</b>
      </label>;
    })}
  </div>;
}

function ToggleChoice({ option, selectedIds, onToggle, onOpenHelp }: { option: ConfiguratorOption; selectedIds: string[]; onToggle: (choiceId: string) => void; onOpenHelp: () => void }) {
  const choice = option.choices[0];
  if (!choice) return null;
  const selected = selectedIds.includes(choice.id);
  return <label className={`product-config-toggle${selected ? ' is-selected' : ''}`}>
    <input checked={selected} onChange={() => onToggle(choice.id)} type="checkbox" />
    <span className="product-config-toggle__switch" aria-hidden="true" />
    <span className="product-config-toggle__copy">{option.publicName}</span>
    <b className={choice.priceAdjustmentMinor ? 'is-price' : undefined}>{adjustmentLabel(choice.priceAdjustmentMinor ?? 0)}</b>
    {hasHelp(option) ? <button aria-label={`Подробнее: ${option.publicName}`} className="product-config-toggle__info ui-icon-button" onClick={(event) => { event.preventDefault(); onOpenHelp(); }} type="button"><IconInfo /></button> : null}
  </label>;
}

function ConfigurationOption({ option, selectedIds, onChange, onOpenHelp, showDevelopmentDiagnostics }: { option: ConfiguratorOption; selectedIds: string[]; onChange: (choiceId: string) => void; onOpenHelp: () => void; showDevelopmentDiagnostics?: boolean }) {
  if (option.inputType === 'boolean') return <article className="product-config-option-row"><ToggleChoice onOpenHelp={onOpenHelp} onToggle={onChange} option={option} selectedIds={selectedIds} /></article>;
  return <article className="product-config-option-card">
    {option.media.length ? <OptionMediaPreview compact option={option} /> : <DevelopmentDiagnostic visible={showDevelopmentDiagnostics}>Нужно добавить фото</DevelopmentDiagnostic>}
    <OptionHeading onOpenHelp={onOpenHelp} option={option} showDevelopmentDiagnostics={showDevelopmentDiagnostics} />
    <ChoiceCards onSelect={onChange} option={option} selectedIds={selectedIds} />
  </article>;
}

function ConfigurationSection({ children, index, title }: { children: React.ReactNode; index: string; title: string }) {
  return <section className="product-config-section"><div className="product-config-section-label"><span>{index}</span><h2>{title}</h2></div>{children}</section>;
}

function OptionHelp({ option, onClose, showDevelopmentDiagnostics }: { option: ConfiguratorOption; onClose: () => void; showDevelopmentDiagnostics?: boolean }) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeButton.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return <Dialog className="product-config-help-dialog" labelledBy="configurator-help-title" onDismiss={onClose}>
    <div className="product-config-help">
      <button aria-label="Закрыть справку" className="ui-icon-button product-config-help__close" onClick={onClose} ref={closeButton} type="button"><IconClose /></button>
      {option.media.length ? <OptionMediaPreview option={option} /> : null}
      <div className="product-config-help__content">
        <p className="eyebrow">ПОДРОБНЕЕ ОБ ОПЦИИ</p>
        <h2 id="configurator-help-title">{option.publicName}</h2>
        {option.description ? <p>{option.description}</p> : <DevelopmentDiagnostic visible={showDevelopmentDiagnostics}>Нужно добавить текст справки</DevelopmentDiagnostic>}
        {option.media[0]?.caption ? <p className="product-config-help__caption">{option.media[0].caption}</p> : null}
      </div>
    </div>
  </Dialog>;
}

export function ProductConfigurator({ data, embedded = false }: { data: ProductConfiguratorData; embedded?: boolean }) {
  const [selections, setSelections] = useState<ConfigurationSelectionInput[]>(() => initialSelections(data.options, data.side));
  const [helpAssignmentId, setHelpAssignmentId] = useState<string | null>(null);
  const validation = useMemo(() => validateConfiguration(data.options, selections, { side: data.side }), [data.options, data.side, selections]);
  const calculation = useMemo(() => calculateConfiguration(data.basePriceMinor ?? 0, data.options, selections), [data.basePriceMinor, data.options, selections]);
  const visibleOptions = data.options.filter((option) => validation.visibleAssignmentIds.includes(option.assignmentId));
  const groups = data.groups.map((group) => ({ ...group, options: visibleOptions.filter((option) => option.groupId === group.id) })).filter((group) => group.options.length > 0);
  const ungroupedOptions = visibleOptions.filter((option) => option.groupId === null);
  const helpOption = data.options.find((option) => option.assignmentId === helpAssignmentId) ?? null;
  const selectedOptions = selections.flatMap((selection) => {
    const option = data.options.find((candidate) => candidate.assignmentId === selection.assignmentId);
    if (!option || !validation.visibleAssignmentIds.includes(option.assignmentId)) return [];
    return selection.choiceIds.flatMap((choiceId) => {
      const choice = option.choices.find((candidate) => candidate.id === choiceId);
      return choice ? [{ option, choice }] : [];
    });
  });

  function updateSelection(option: ConfiguratorOption, choiceId: string) {
    setSelections((current) => {
      const existing = selectionFor(current, option.assignmentId);
      const nextChoiceIds = option.inputType === 'multiple_choice'
        ? existing.includes(choiceId) ? existing.filter((id) => id !== choiceId) : [...existing, choiceId]
        : option.inputType === 'boolean' ? existing.includes(choiceId) ? [] : [choiceId] : [choiceId];
      const next = current.filter((selection) => selection.assignmentId !== option.assignmentId);
      return nextChoiceIds.length ? [...next, { assignmentId: option.assignmentId, choiceIds: nextChoiceIds }] : next;
    });
  }

  const configurator = <>
    {!embedded ? <div className="product-configurator__top">
      <nav aria-label="Хлебные крошки" className="ui-breadcrumbs"><span><Link href="/">Главная</Link><span aria-hidden="true">/</span></span><span>Конфигуратор</span></nav>
      <header className="product-configurator-header">
        <p className="eyebrow">НАСТРОЙКА ДЕТАЛИ</p>
        <h1>{data.productName}</h1>
        <p>Выберите подготовку крыла под комплектацию вашего автомобиля.</p>
      </header>
    </div> : null}
    <div className="product-configurator-layout">
      <section className="product-config-panel" aria-label="Настройка детали">
        {!embedded ? <div className="product-config-mobile-preview"><ProductPreview data={data} /></div> : null}
        {groups.map((group, index) => <ConfigurationSection index={String(index + 1).padStart(2, '0')} key={group.id} title={group.title}><>{group.description ? <p className="product-config-section__lead">{group.description}</p> : null}<div className="product-config-preparation-grid" data-presentation={group.presentationType}>{group.options.map((option) => <ConfigurationOption key={option.assignmentId} onChange={(choiceId) => updateSelection(option, choiceId)} onOpenHelp={() => setHelpAssignmentId(option.assignmentId)} option={option} selectedIds={selectionFor(selections, option.assignmentId)} showDevelopmentDiagnostics={data.showDevelopmentDiagnostics} />)}</div></></ConfigurationSection>)}
        {ungroupedOptions.length ? <ConfigurationSection index={String(groups.length + 1).padStart(2, '0')} title="Настройка"><div className="product-config-preparation-grid">{ungroupedOptions.map((option) => <ConfigurationOption key={option.assignmentId} onChange={(choiceId) => updateSelection(option, choiceId)} onOpenHelp={() => setHelpAssignmentId(option.assignmentId)} option={option} selectedIds={selectionFor(selections, option.assignmentId)} showDevelopmentDiagnostics={data.showDevelopmentDiagnostics} />)}</div></ConfigurationSection> : null}
        <div className="product-config-mobile-summary"><ProductPreview calculation={calculation} data={data} selectedOptions={selectedOptions} validation={validation} /></div>
      </section>
      <aside className="product-config-preview" aria-label="Итог конфигурации"><ProductPreview calculation={calculation} data={data} selectedOptions={selectedOptions} validation={validation} /></aside>
    </div>
    {helpOption ? <OptionHelp onClose={() => setHelpAssignmentId(null)} option={helpOption} showDevelopmentDiagnostics={data.showDevelopmentDiagnostics} /> : null}
  </>;
  return <main className={`product-configurator${embedded ? ' product-configurator--embedded' : ''}`}>{configurator}</main>;
}

function ProductPreview({ calculation, data, selectedOptions, validation }: {
  calculation?: ReturnType<typeof calculateConfiguration>;
  data: ProductConfiguratorData;
  selectedOptions?: Array<{ option: ConfiguratorOption; choice: ConfiguratorOption['choices'][number] }>;
  validation?: ReturnType<typeof validateConfiguration>;
}) {
  const details = calculation && selectedOptions && validation ? { calculation, selectedOptions, validation } : null;
  return <div className="product-config-preview-sticky">
    <ProductMediaFrame alt={`Фотография: ${data.productName}`} className="product-config-product-image" label="Фотография детали готовится" />
    <div className="product-config-preview__product">
      <div><p className="eyebrow">{data.warehouseName}</p><h2>{data.productName}</h2><p>{sideLabel(data.side)}</p></div>
      <Badge tone="info">{sideLabel(data.side)}</Badge>
    </div>
    {details ? <SummaryPanel className="product-config-summary">
      <div className="product-config-summary__body">
        <div className="product-config-summary__line"><span>Базовая цена</span><strong>{data.basePriceMinor === null ? 'Уточняется' : money(data.basePriceMinor)}</strong></div>
        <div className="product-config-summary__selection"><span>Выбрано</span>{details.selectedOptions.length ? <ul>{details.selectedOptions.map(({ option, choice }) => <li key={`${option.assignmentId}-${choice.id}`}><span>{choice.publicName}</span>{choice.priceAdjustmentMinor ? <b>{adjustmentLabel(choice.priceAdjustmentMinor)}</b> : <em>включено</em>}</li>)}</ul> : <p>Без дополнительной подготовки</p>}</div>
        <div className="product-config-summary__total"><span>Итого</span><strong>{data.basePriceMinor === null ? 'Уточняется' : money(details.calculation.price.totalPriceMinor)}</strong></div>
        <dl className="product-config-summary__metrics"><div><dt>Оценочный вес</dt><dd>{weightLabel(data.estimatedGrossWeightGrams, details.calculation.weightAdjustmentGrams)}</dd></div><div><dt>Срок изготовления</dt><dd>{leadTimeLabel(data.leadTime, details.calculation.leadTimeAdjustmentDays, details.calculation.productionTimeMinutes)}</dd></div></dl>
        <p className={`product-config-validation${details.validation.valid ? ' is-valid' : ''}`} role={details.validation.valid ? 'status' : 'alert'}>{details.validation.valid ? 'Конфигурация корректна.' : 'Проверьте выбранную подготовку.'}</p>
      </div>
    </SummaryPanel> : <div className="product-config-preview__hint">Выберите исполнение и подготовку — итог появится здесь.</div>}
  </div>;
}
