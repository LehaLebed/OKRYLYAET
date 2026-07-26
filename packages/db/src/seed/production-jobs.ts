import { and, asc, eq, isNull } from 'drizzle-orm';

import { database } from '../client';
import {
  manufacturer,
  product,
  productOption,
  productOptionAssignment,
  productOptionChoice,
  productOptionChoiceOperation,
  productProductionOperation,
  productVariant,
  productionGroup,
  productionJob,
  productionJobEvent,
  productionJobOperation,
  productionJobQualityInspection,
  productionOperation,
  productionStageDefinition,
  productionStageTransition,
  vehicleBody,
  vehicleModel,
} from '../schema';

const stageDefinitions = [
  ['new', 'Новое'],
  ['scheduled', 'Запланировано'],
  ['forming', 'Формование'],
  ['demolding', 'Выемка'],
  ['trimming', 'Обрезка'],
  ['preparation', 'Подготовка'],
  ['embedded_inserts', 'Закладные'],
  ['quality_control', 'Контроль качества'],
  ['packaging', 'Упаковка'],
  ['warehouse', 'Склад'],
  ['completed', 'Завершено'],
] as const;

function snapshot(side: 'left' | 'right', selections: string[], managerNote: string) {
  return {
    version: 1,
    execution: 'REINFORCED',
    component: side,
    selections,
    customerNotes: null,
    managerNotes: managerNote,
    pricing: { developmentOnly: true },
    frozenAt: '2026-07-26T00:00:00.000Z',
  };
}

export async function seedProductionJobs(): Promise<void> {
  const db = database();
  const stageIds = new Map<string, string>();
  for (const [sortOrder, [code, title]] of stageDefinitions.entries()) {
    const [stage] = await db.insert(productionStageDefinition)
      .values({ code, title, sortOrder, terminal: code === 'completed' })
      .onConflictDoUpdate({ target: productionStageDefinition.code, set: { title, sortOrder, active: true, terminal: code === 'completed', archivedAt: null } })
      .returning({ id: productionStageDefinition.id });
    stageIds.set(code, stage!.id);
  }
  const transitions = [
    ['new', 'scheduled', 'START_SCHEDULING', 'Начать планирование', false], ['scheduled', 'forming', 'START_FORMING', 'Начать формование', false], ['forming', 'demolding', 'FINISH_FORMING', 'Завершить формование', false], ['demolding', 'trimming', 'DEMOLD_PRODUCT', 'Извлечь изделие', false], ['trimming', 'preparation', 'FINISH_TRIMMING', 'Завершить обрезку', false], ['preparation', 'embedded_inserts', 'FINISH_PREPARATION', 'Завершить подготовку', false], ['embedded_inserts', 'quality_control', 'START_QC', 'Передать на контроль', false], ['quality_control', 'packaging', 'QC_PASSED', 'QC пройден', false], ['quality_control', 'preparation', 'QC_FAILED', 'QC не пройден · вернуть в подготовку', true], ['packaging', 'warehouse', 'FINISH_PACKAGING', 'Завершить упаковку', false], ['warehouse', 'completed', 'COMPLETE_PRODUCTION', 'Завершить производство', false],
  ] as const;
  for (const [sortOrder, [from, to, code, label, requiresNote]] of transitions.entries()) await db.insert(productionStageTransition).values({ fromStageDefinitionId: stageIds.get(from)!, toStageDefinitionId: stageIds.get(to)!, commandCode: code, commandLabel: label, requiresNote, sortOrder }).onConflictDoUpdate({ target: productionStageTransition.commandCode, set: { commandLabel: label, requiresNote, sortOrder, active: true, archivedAt: null } });

  const [lc100Product] = await db.select({ id: product.id }).from(product).where(eq(product.slug, 'front-fender')).limit(1);
  const [lc100Body] = await db.select({ id: vehicleBody.id }).from(vehicleBody)
    .innerJoin(vehicleModel, eq(vehicleBody.vehicleModelId, vehicleModel.id))
    .innerJoin(manufacturer, eq(vehicleModel.manufacturerId, manufacturer.id))
    .where(and(eq(manufacturer.slug, 'toyota'), eq(vehicleModel.slug, 'land-cruiser'), eq(vehicleBody.slug, '100'))).limit(1);
  if (!lc100Product || !lc100Body) throw new Error('Production seed requires the LC100 catalog foundation.');

  const variants = await db.select({ id: productVariant.id, side: productVariant.side }).from(productVariant)
    .where(and(eq(productVariant.productId, lc100Product.id), isNull(productVariant.archivedAt)));
  const leftId = variants.find((item) => item.side === 'left')?.id;
  const rightId = variants.find((item) => item.side === 'right')?.id;
  if (!leftId || !rightId) throw new Error('Production seed requires left and right LC100 physical variants.');

  const [pairGroup] = await db.insert(productionGroup).values({
    code: 'DEV-LC100-PAIR-001',
    title: 'Комплект передних крыльев LC100',
    groupType: 'commercial_pair',
    commercialContextSnapshot: { commercialItem: 'Комплект передних крыльев LC100', vehicle: 'Toyota Land Cruiser 100', sharedExecution: 'REINFORCED', developmentFixture: true },
  }).onConflictDoUpdate({ target: productionGroup.code, set: { title: 'Комплект передних крыльев LC100', commercialContextSnapshot: { commercialItem: 'Комплект передних крыльев LC100', vehicle: 'Toyota Land Cruiser 100', sharedExecution: 'REINFORCED', developmentFixture: true } } }).returning({ id: productionGroup.id });

  const jobs: Array<{ code: string; groupId: string | null; variantId: string; stage: string; priority: 'normal' | 'high'; selection: string[]; note: string }> = [
    { code: 'DEV-LC100-PAIR-LEFT-001', groupId: pairGroup!.id, variantId: leftId, stage: 'warehouse', priority: 'high', selection: ['Усиленное исполнение', 'Монтажные отверстия', 'Отверстие под антенну', 'Отверстия под широкий молдинг', 'Закладные под зеркало'], note: 'Левая часть комплекта; готова к приёмке на склад.' },
    { code: 'DEV-LC100-PAIR-RIGHT-001', groupId: pairGroup!.id, variantId: rightId, stage: 'preparation', priority: 'high', selection: ['Усиленное исполнение', 'Монтажные отверстия', 'Отверстие под повторитель', 'Отверстия под широкий молдинг'], note: 'Правая часть комплекта; подготовка под повторитель.' },
    { code: 'DEV-LC100-LEFT-STOCK-001', groupId: null, variantId: leftId, stage: 'scheduled', priority: 'normal', selection: ['Стандартная толщина'], note: 'Пополнение универсального складского остатка.' },
    { code: 'DEV-LC100-RIGHT-QC-001', groupId: null, variantId: rightId, stage: 'quality_control', priority: 'normal', selection: ['Стандартная толщина'], note: 'Пополнение универсального складского остатка; ожидает визуальный контроль.' },
    { code: 'DEV-LC100-LEFT-STOCK-RECEIVED-001', groupId: null, variantId: leftId, stage: 'warehouse', priority: 'normal', selection: ['Стандартная толщина'], note: 'Готовое универсальное левое крыло.' },
    { code: 'DEV-LC100-RIGHT-REINF-RECEIVED-001', groupId: null, variantId: rightId, stage: 'warehouse', priority: 'normal', selection: ['Усиленное исполнение'], note: 'Готовое усиленное правое крыло.' },
    { code: 'DEV-LC100-LEFT-PREPARED-RECEIVED-001', groupId: null, variantId: leftId, stage: 'warehouse', priority: 'high', selection: ['Усиленное исполнение', 'Отверстие под антенну', 'Отверстия под широкий молдинг'], note: 'Подготовленное левое крыло для точного совпадения.' },
    { code: 'DEV-LC100-LEFT-PARTIAL-RECEIVED-001', groupId: null, variantId: leftId, stage: 'warehouse', priority: 'normal', selection: ['Усиленное исполнение', 'Монтажные отверстия'], note: 'Частично подготовленное изделие.' },
    { code: 'DEV-LC100-RIGHT-CANCELLED-RECEIVED-001', groupId: null, variantId: rightId, stage: 'warehouse', priority: 'normal', selection: ['Усиленное исполнение', 'Отверстие под повторитель'], note: 'Отменённый заказ: подготовка сохранена в точном состоянии.' },
    { code: 'DEV-LC100-LEFT-RESERVED-RECEIVED-001', groupId: null, variantId: leftId, stage: 'warehouse', priority: 'normal', selection: ['Стандартная толщина'], note: 'Физическое изделие для проверки резерва.' },
    { code: 'DEV-LC100-LEFT-QUARANTINE-RECEIVED-001', groupId: null, variantId: leftId, stage: 'warehouse', priority: 'normal', selection: ['Стандартная толщина'], note: 'Изделие для проверки карантина.' },
    { code: 'DEV-LC100-LEFT-ELIGIBLE-001', groupId: null, variantId: leftId, stage: 'warehouse', priority: 'normal', selection: ['Стандартная толщина'], note: 'Готово к приёмке, но ещё не принято.' },
    { code: 'DEV-LC100-RIGHT-ELIGIBLE-002', groupId: null, variantId: rightId, stage: 'warehouse', priority: 'normal', selection: ['Усиленное исполнение'], note: 'Готово к приёмке, но ещё не принято.' },
    { code: 'DEV-LC100-LEFT-ELIGIBLE-003', groupId: null, variantId: leftId, stage: 'warehouse', priority: 'normal', selection: ['Стандартная толщина'], note: 'Резервное development-задание для проверки приёмки.' },
  ];

  const baseOperations = await db.select({ id: productionOperation.id, code: productionOperation.code, title: productionOperation.internalTitle, instruction: productionOperation.instruction, stage: productionOperation.productionStage, sortOrder: productProductionOperation.sortOrder })
    .from(productProductionOperation).innerJoin(productionOperation, eq(productProductionOperation.productionOperationId, productionOperation.id))
    .where(and(eq(productProductionOperation.productId, lc100Product.id), eq(productProductionOperation.active, true), isNull(productProductionOperation.archivedAt))).orderBy(asc(productProductionOperation.sortOrder));
  const optionOperations = await db.select({ id: productionOperation.id, code: productionOperation.code, title: productionOperation.internalTitle, instruction: productionOperation.instruction, stage: productionOperation.productionStage, sortOrder: productOptionChoiceOperation.sortOrder, optionCode: productOption.code, choiceCode: productOptionChoice.code, irreversible: productOptionChoiceOperation.irreversibleOnCompletion })
    .from(productOptionChoiceOperation)
    .innerJoin(productOptionAssignment, eq(productOptionChoiceOperation.productOptionAssignmentId, productOptionAssignment.id))
    .innerJoin(productOption, eq(productOptionAssignment.productOptionId, productOption.id))
    .innerJoin(productOptionChoice, eq(productOptionChoiceOperation.productOptionChoiceId, productOptionChoice.id))
    .innerJoin(productionOperation, eq(productOptionChoiceOperation.productionOperationId, productionOperation.id))
    .where(and(eq(productOptionAssignment.productId, lc100Product.id), eq(productOptionChoiceOperation.active, true), isNull(productOptionChoiceOperation.archivedAt)));

  for (const job of jobs) {
    const [record] = await db.insert(productionJob).values({
      code: job.code,
      productionGroupId: job.groupId,
      productVariantId: job.variantId,
      vehicleBodyId: lc100Body.id,
      currentStageDefinitionId: stageIds.get(job.stage)!,
      configurationSnapshot: snapshot(job.variantId === leftId ? 'left' : 'right', job.selection, job.note),
      priority: job.priority,
    }).onConflictDoUpdate({ target: productionJob.code, set: { productionGroupId: job.groupId, currentStageDefinitionId: stageIds.get(job.stage)!, configurationSnapshot: snapshot(job.variantId === leftId ? 'left' : 'right', job.selection, job.note), priority: job.priority, updatedAt: new Date() } }).returning({ id: productionJob.id });

    const selectedKeys = new Set<string>();
    if (job.selection.includes('Усиленное исполнение')) selectedKeys.add('THICKNESS:REINFORCED');
    if (job.selection.includes('Монтажные отверстия')) selectedKeys.add('MOUNTING_HOLES:YES');
    if (job.selection.includes('Отверстие под антенну')) selectedKeys.add('ANTENNA_HOLE:YES');
    if (job.selection.includes('Отверстие под повторитель')) selectedKeys.add('SIDE_REPEATER_OPENING:YES');
    if (job.selection.includes('Отверстия под широкий молдинг')) selectedKeys.add('MOLDING_TYPE:WIDE');
    if (job.selection.includes('Закладные под зеркало')) selectedKeys.add('MIRROR_EMBEDDED_MOUNTS:YES');
    const mapped = optionOperations.filter((item) => selectedKeys.has(`${item.optionCode}:${item.choiceCode}`));
    const allOperations = [...baseOperations.map((item) => ({ ...item, irreversible: false })), ...mapped.filter((item) => !baseOperations.some((base) => base.id === item.id))]
      .sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
    for (const [sequence, operation] of allOperations.entries()) await db.insert(productionJobOperation).values({
      productionJobId: record!.id,
      productionOperationId: operation.id,
      sequence,
      titleSnapshot: operation.title,
      instructionSnapshot: operation.instruction,
      stageCodeSnapshot: operation.stage,
      status: operation.stage === job.stage ? 'in_progress' : 'pending',
      irreversibleOnCompletion: operation.irreversible,
    }).onConflictDoUpdate({ target: [productionJobOperation.productionJobId, productionJobOperation.sequence], set: { titleSnapshot: operation.title, instructionSnapshot: operation.instruction, stageCodeSnapshot: operation.stage, irreversibleOnCompletion: operation.irreversible } });

    const [event] = await db.select({ id: productionJobEvent.id }).from(productionJobEvent).where(eq(productionJobEvent.productionJobId, record!.id)).limit(1);
    if (!event) await db.insert(productionJobEvent).values({ productionJobId: record!.id, eventType: 'created', nextStageDefinitionId: stageIds.get(job.stage)!, actorSubject: 'development-seed', payload: { developmentFixture: true } });
    if (job.stage === 'warehouse') {
      const [inspection] = await db.select({ id: productionJobQualityInspection.id }).from(productionJobQualityInspection).where(eq(productionJobQualityInspection.productionJobId, record!.id)).limit(1);
      if (!inspection) await db.insert(productionJobQualityInspection).values({ productionJobId: record!.id, result: 'approved', inspectorSubject: 'development-seed', inspectedAt: new Date(), comment: 'Пройденный development QC' });
    }
  }
}
