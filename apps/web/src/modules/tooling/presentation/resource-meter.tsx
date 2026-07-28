import { calculateToolResource } from '../domain/tool';

export function ToolResourceMeter({
  currentShots,
  maxShots,
  showNumbers = false,
}: {
  currentShots: number;
  maxShots: number;
  showNumbers?: boolean;
}) {
  const resource = calculateToolResource(currentShots, maxShots);
  const label = `${currentShots.toLocaleString('ru-RU')} / ${maxShots.toLocaleString('ru-RU')}`;

  return (
    <div className={`tooling-resource tooling-resource--${resource.tone}`}>
      {showNumbers ? (
        <div className="tooling-resource__numbers">
          <strong>{label}</strong>
          <span>{Math.max(0, resource.remainingPercent)}% осталось</span>
        </div>
      ) : null}
      <div
        aria-label={`Использовано ${resource.usedPercent}% ресурса`}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={resource.usedPercent}
        className="tooling-resource__track"
        role="progressbar"
      >
        <span style={{ width: `${resource.usedPercent}%` }} />
      </div>
      {!showNumbers ? <small>{Math.max(0, resource.remainingPercent)}%</small> : null}
    </div>
  );
}
