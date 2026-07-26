import Link from 'next/link';

import { Badge, Card, EmptyState, ProductMediaFrame, StatCard } from '../ui';

type Board = Awaited<ReturnType<typeof import('@okrylyaet/db/production-jobs').listProductionBoard>>;
type Workspace = NonNullable<Awaited<ReturnType<typeof import('@okrylyaet/db/production-jobs').getProductionJobWorkspace>>>;

function date(value: Date | null) {
  return value ? new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' }).format(value) : 'Не запланировано';
}

function priorityTone(priority: string) {
  return priority === 'urgent' ? 'danger' : priority === 'high' ? 'warning' : priority === 'normal' ? 'info' : 'neutral';
}

function priorityLabel(priority: string) {
  return ({ low: 'Низкий', normal: 'Обычный', high: 'Высокий', urgent: 'Срочный' } as Record<string, string>)[priority] ?? priority;
}

function stageTone(code: string) {
  return code === 'completed' ? 'success' : code === 'quality_control' ? 'warning' : 'info';
}

type BoardFilters = { query?: string; vehicle?: string; product?: string; stage?: string; priority?: string; worker?: string };

export function ProductionDashboard({ action, board, filters }: { action: (formData: FormData) => Promise<void>; board: Board; filters: BoardFilters }) {
  const normalizedQuery = filters.query?.toLocaleLowerCase('ru-RU');
  const filteredJobs = board.jobs.filter((job) => {
    const vehicle = [job.manufacturer, job.vehicleModel, job.vehicleBody].filter(Boolean).join(' ');
    return (!normalizedQuery || `${job.product} ${vehicle} ${job.code}`.toLocaleLowerCase('ru-RU').includes(normalizedQuery))
      && (!filters.vehicle || vehicle === filters.vehicle)
      && (!filters.product || job.product === filters.product)
      && (!filters.stage || job.stageCode === filters.stage)
      && (!filters.priority || job.priority === filters.priority)
      && (!filters.worker || job.assignedWorkerSubject === filters.worker);
  });
  const vehicles = [...new Set(board.jobs.map((job) => [job.manufacturer, job.vehicleModel, job.vehicleBody].filter(Boolean).join(' ')))].sort();
  const products = [...new Set(board.jobs.map((job) => job.product))].sort();
  const workers = [...new Set(board.jobs.map((job) => job.assignedWorkerSubject).filter((value): value is string => Boolean(value)))].sort();
  return <main className="production-dashboard">
    <section className="production-dashboard__intro"><div><p className="eyebrow">ПРОИЗВОДСТВО · ОПЕРАЦИОННАЯ ДОСКА</p><h2>Работа мастерской</h2><p>Каждая карточка — одно физическое изделие. Комплект объединяется в группу, но левое и правое крыло проходят производство независимо.</p></div><div className="production-dashboard__actions"><Link className="ui-button ui-button--secondary ui-button--md" href="/control/operations">Библиотека операций</Link></div></section>
    <section aria-label="Производственные показатели" className="production-dashboard__kpis"><StatCard label="Работ на сегодня" value={String(board.kpis.today)} /><StatCard label="В работе" value={String(board.kpis.inProgress)} /><StatCard label="Ожидают QC" value={String(board.kpis.qcWaiting)} /><StatCard label="Готовы к складу" value={String(board.kpis.readyToShip)} /><StatCard label="Просрочено" value={String(board.kpis.delayed)} /></section>
    <form className="production-dashboard__filters" aria-label="Фильтры производства"><input defaultValue={filters.query} name="query" placeholder="Поиск по работе" type="search" /><select defaultValue={filters.vehicle ?? ''} name="vehicle"><option value="">Все автомобили</option>{vehicles.map((vehicle) => <option key={vehicle}>{vehicle}</option>)}</select><select defaultValue={filters.product ?? ''} name="product"><option value="">Все изделия</option>{products.map((product) => <option key={product}>{product}</option>)}</select><select defaultValue={filters.stage ?? ''} name="stage"><option value="">Все стадии</option>{board.stages.map((stage) => <option key={stage.code} value={stage.code}>{stage.title}</option>)}</select><select defaultValue={filters.priority ?? ''} name="priority"><option value="">Все приоритеты</option><option value="urgent">Срочный</option><option value="high">Высокий</option><option value="normal">Обычный</option><option value="low">Низкий</option></select><select defaultValue={filters.worker ?? ''} name="worker"><option value="">Все исполнители</option>{workers.map((worker) => <option key={worker}>{worker}</option>)}</select><button className="ui-button ui-button--secondary ui-button--sm" type="submit">Показать</button></form>
    <section aria-label="Производственная доска" className="production-board">{board.stages.map((stage) => {
      const jobs = filteredJobs.filter((job) => job.stageCode === stage.code);
      return <article className="production-board__column" key={stage.id}><header><div><span>{stage.title}</span><small>{jobs.length}</small></div></header><div className="production-board__cards">{jobs.length ? jobs.map((job) => { const safe = job.nextCommands.length === 1 && !job.nextCommands[0]?.requiresNote; return <article className="production-job-card" key={job.id}><Link aria-label={`Открыть задание: ${job.product}`} className="production-job-card__detail" href={`/control/production/jobs/${job.id}`}><ProductMediaFrame alt={`Изделие: ${job.product}`} label={job.side === 'left' ? 'ЛЕВОЕ' : 'ПРАВОЕ'} /><div className="production-job-card__head"><Badge tone={stageTone(job.stageCode)}>{job.stageTitle}</Badge><Badge tone={priorityTone(job.priority)}>{priorityLabel(job.priority)}</Badge></div><strong>{job.product}</strong><p>{[job.manufacturer, job.vehicleModel, job.vehicleBody].filter(Boolean).join(' · ')}</p>{job.groupTitle ? <small>Группа · {job.groupTitle}</small> : <small>Складское пополнение</small>}<div className="production-job-card__badges">{job.snapshot.execution ? <Badge>{job.snapshot.execution === 'REINFORCED' ? 'Усиленное' : job.snapshot.execution}</Badge> : null}{job.snapshot.selections?.slice(1, 3).map((selection) => <Badge key={selection}>{selection}</Badge>)}</div><footer><span>{job.currentOperation}</span><time>Готовность: {date(job.plannedCompletionAt)}</time></footer></Link>{safe ? <form action={action}><input name="jobId" type="hidden" value={job.id} /><input name="transitionId" type="hidden" value={job.nextCommands[0]!.id} /><button aria-label={`${job.product}: ${job.nextCommands[0]!.label}`} className="ui-button ui-button--primary ui-button--sm" type="submit">{job.nextCommands[0]!.label}</button></form> : job.nextCommands.length ? <Link className="production-job-card__complex" href={`/control/production/jobs/${job.id}`}>Открыть для действия</Link> : null}</article>; }) : <div className="production-board__empty">Нет работ</div>}</div></article>;
    })}</section>
  </main>;
}

export function ProductionJobWorkspace({ job, action }: { job: Workspace; action: (formData: FormData) => Promise<void> }) {
  const currentOperation = job.operations.find((operation) => operation.status === 'in_progress') ?? job.operations.find((operation) => operation.status === 'pending');
  return <main className="production-job-workspace"><header className="production-job-workspace__header"><ProductMediaFrame alt={`Изделие: ${job.product}`} label={job.side === 'left' ? 'ЛЕВОЕ КРЫЛО' : 'ПРАВОЕ КРЫЛО'} /><div><p className="eyebrow">{job.groupTitle ? `ГРУППА · ${job.groupTitle}` : 'СКЛАДСКОЕ ПОПОЛНЕНИЕ'}</p><h2>{job.product}</h2><p>{[job.manufacturer, job.vehicleModel, job.vehicleBody].filter(Boolean).join(' · ')} · {job.code}</p><div className="production-job-workspace__status"><Badge tone={stageTone(job.stageCode)}>{job.stageTitle}</Badge><Badge tone={priorityTone(job.priority)}>{priorityLabel(job.priority)}</Badge><span>Создано {date(job.createdAt)}</span></div></div></header>
    <section className="production-job-workspace__command"><span>Следующее действие</span>{job.nextCommands.length ? <div>{job.nextCommands.map((command, index) => <form action={action} key={command.id}><input name="jobId" type="hidden" value={job.id} /><input name="transitionId" type="hidden" value={command.id} />{command.requiresNote ? <textarea name="note" placeholder="Причина возврата в производство" required /> : null}<button className={`ui-button ui-button--${index === 0 ? 'primary' : 'secondary'} ui-button--lg`} type="submit">{command.label}</button></form>)}</div> : <strong>Производство завершено</strong>}</section>
    <section className="production-job-workspace__facts"><Card><span>Текущая операция</span><strong>{currentOperation?.title ?? 'Операции завершены'}</strong></Card><Card><span>Плановая готовность</span><strong>{date(job.plannedCompletionAt)}</strong></Card><Card><span>Склад</span><strong>{job.warehouseStatus === 'received' ? 'Принято' : 'Не принято'}</strong></Card><Card><span>Исполнитель</span><strong>{job.assignedWorkerSubject ?? 'Не назначен'}</strong></Card></section>
    <nav aria-label="Разделы задания" className="production-job-workspace__nav"><a href="#overview">Обзор</a><a href="#configuration">Снимок конфигурации</a><a href="#operations">Операции</a><a href="#quality">Контроль</a><a href="#history">История</a><span>Вложения · позже</span></nav>
    <section id="overview" className="production-job-workspace__section"><h3>Что нужно сделать</h3><p>Это независимое физическое изделие. Коммерческая связь с комплектом сохраняется в группе, но стадия, QC и складской статус принадлежат этому заданию.</p><dl><div><dt>Текущая стадия</dt><dd>{job.stageTitle}</dd></div><div><dt>Состояние конфигурации</dt><dd>{job.operations.some((operation) => operation.irreversible && operation.completedAt) ? 'Изменения ограничены необратимой операцией' : 'Изменения требуют явного решения'}</dd></div><div><dt>Менеджерская заметка</dt><dd>{job.snapshot.managerNotes ?? 'Нет заметки'}</dd></div></dl></section>
    <section id="configuration" className="production-job-workspace__section"><h3>Зафиксированная конфигурация</h3><p>Показаны данные, сохранённые при создании задания. Изменения товара и опций не перепишут этот снимок.</p><div className="production-job-workspace__selection-list">{job.snapshot.selections?.map((selection) => <Badge key={selection} tone="info">{selection}</Badge>) ?? <span>Базовая конфигурация</span>}</div></section>
    <section id="operations" className="production-job-workspace__section"><h3>Операции</h3><div className="production-job-workspace__operations">{job.operations.map((operation) => <article key={operation.id}><div><Badge tone={operation.status === 'completed' ? 'success' : operation.status === 'in_progress' ? 'info' : 'neutral'}>{operation.status === 'in_progress' ? 'В работе' : operation.status === 'completed' ? 'Завершена' : 'Ожидает'}</Badge><strong>{operation.title}</strong><span>{operation.instruction ?? 'Инструкция будет добавлена в библиотеке операций.'}</span></div><aside><span>{operation.worker ?? 'Исполнитель не назначен'}</span>{operation.irreversible ? <Badge tone="warning">Необратимо после выполнения</Badge> : null}</aside></article>)}</div></section>
    <section id="quality" className="production-job-workspace__section"><h3>Контроль качества</h3>{job.quality.length ? <div className="production-job-workspace__operations">{job.quality.map((inspection) => <article key={inspection.id}><div><Badge tone={inspection.result === 'approved' ? 'success' : inspection.result === 'pending' ? 'warning' : 'danger'}>{inspection.result}</Badge><strong>{inspection.comment ?? 'Без комментария'}</strong></div><aside><span>{inspection.inspector ?? 'Инспектор не указан'}</span><span>{date(inspection.inspectedAt)}</span></aside></article>)}</div> : <EmptyState title="Контроль ещё не зарегистрирован" description="Здесь появится визуальный QC этого физического изделия." />}</section>
    <section id="history" className="production-job-workspace__section"><h3>История</h3><ol className="production-job-workspace__timeline">{job.events.map((event) => <li key={event.id}><span /><div><strong>{({ created: 'Задание создано', scheduled: 'Запланировано', stage_changed: 'Стадия изменена', completed: 'Завершено' } as Record<string, string>)[event.type] ?? event.type}</strong><p>{date(event.occurredAt)} · {event.actor ?? 'Система'}</p></div></li>)}</ol></section>
  </main>;
}
