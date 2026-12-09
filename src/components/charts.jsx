import { useState } from 'react';
import { CATEGORIES, CATEGORY_ORDER } from '../config';

/** Tooltip that follows the pointer inside a positioned chart container. */
function useTooltip() {
  const [tip, setTip] = useState(null);
  // Keep the tooltip inside the chart so it never causes sideways scrolling on phones.
  const place = (box, x, y) => {
    const half = Math.min(110, box.width / 2);
    return { x: Math.max(half, Math.min(box.width - half, x)), y };
  };
  const bind = (content) => ({
    onMouseMove: (e) => {
      const box = e.currentTarget.closest('.chart').getBoundingClientRect();
      setTip({ content, ...place(box, e.clientX - box.left, e.clientY - box.top) });
    },
    onMouseLeave: () => setTip(null),
    // Tap (touch) or keyboard focus shows the tooltip above the mark.
    onFocus: (e) => {
      const box = e.currentTarget.closest('.chart').getBoundingClientRect();
      const r = e.currentTarget.getBoundingClientRect();
      setTip({ content, ...place(box, r.left - box.left + r.width / 2, r.top - box.top) });
    },
    onBlur: () => setTip(null),
    tabIndex: 0,
  });
  const node = tip && (
    <div className="chart-tooltip" style={{ left: tip.x, top: tip.y }} role="tooltip">
      {tip.content}
    </div>
  );
  return [bind, node];
}

/**
 * Horizontal bars, one  per item, each directly labelled with its value.
 * items: [{ key, label, value, color, icon?, sub? }]
 */
export function HBarChart({ items, format = (v) => v, max, ariaLabel }) {
  const [bind, tooltip] = useTooltip();
  const top = max ?? Math.max(1, ...items.map((i) => i.value));
  return (
    <div className="chart hbar" role="group" aria-label={ariaLabel}>
      {items.map((it) => (
        <div className="hbar__row" key={it.key}>
          <div className="hbar__label">
            {it.icon && (
              <span className="hbar__icon" style={{ color: it.color }} aria-hidden="true">
                {it.icon}
              </span>
            )}
            {it.label}
          </div>
          <div
            className="hbar__track"
            {...bind(
              <>
                <strong>{it.label}</strong>
                <div>{format(it.value)}{it.sub ? ` · ${it.sub}` : ''}</div>
              </>,
            )}
            aria-label={`${it.label}: ${format(it.value)}`}
          >
            <div className="hbar__bar" style={{ width: `${(it.value / top) * 100}%`, background: it.color }} />
          </div>
          <div className="hbar__value">{format(it.value)}</div>
        </div>
      ))}
      {tooltip}
    </div>
  );
}

/** Single-series column chart (e.g. submissions per day). */
export function ColumnChart({ data, color = '#257de0', ariaLabel, formatLabel = (d) => d.label }) {
  const [bind, tooltip] = useTooltip();
  const top = Math.max(1, ...data.map((d) => d.value));
  const ticks = [top, Math.round(top / 2), 0];
  return (
    <div className="chart columns" role="group" aria-label={ariaLabel}>
      <div className="columns__axis" aria-hidden="true">
        {ticks.map((t, i) => (
          <span key={i}>{t}</span>
        ))}
      </div>
      <div className="columns__plot">
        <div className="columns__grid" aria-hidden="true">
          <span /><span /><span />
        </div>
        {data.map((d, i) => (
          <div
            key={d.key}
            className="columns__slot"
            {...bind(
              <>
                <strong>{formatLabel(d)}</strong>
                <div>{d.value} submissions</div>
              </>,
            )}
            aria-label={`${formatLabel(d)}: ${d.value}`}
          >
            <div className="columns__bar" style={{ height: `${(d.value / top) * 100}%`, background: color }} />
            <span className={`columns__x${(data.length - 1 - i) % 4 === 0 ? '' : (data.length - 1 - i) % 2 === 0 ? ' columns__x--mid' : ' columns__x--minor'}`}>
              {d.short}
            </span>
          </div>
        ))}
      </div>
      {tooltip}
    </div>
  );
}

// Sequential blue ramp (light → dark) for magnitude.
const BLUE_RAMP = ['#f4f8fe', '#cce3fd', '#9dc8f7', '#6aabf1', '#338ced', '#2370cd', '#1757ac', '#0e3d7e'];

/** Confusion matrix as a row-normalised heatmap (rows = true class, columns = predicted). */
export function ConfusionMatrix({ matrix }) {
  const [bind, tooltip] = useTooltip();
  return (
    <div className="chart cm">
      <div className="cm__scroll">
      <table className="cm__table">
        <caption className="sr-only">Confusion matrix: rows are true categories, columns are predicted categories</caption>
        <thead>
          <tr>
            <th className="cm__corner">
              <span>True ↓</span> <span>Predicted →</span>
            </th>
            {CATEGORY_ORDER.map((c) => (
              <th key={c} scope="col">
                {CATEGORIES[c].short}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {matrix.map((row, i) => {
            const total = row.reduce((a, b) => a + b, 0) || 1;
            return (
              <tr key={i}>
                <th scope="row">{CATEGORIES[CATEGORY_ORDER[i]].short}</th>
                {row.map((v, j) => {
                  const share = v / total;
                  const step = Math.min(BLUE_RAMP.length - 1, Math.round(share * (BLUE_RAMP.length - 1)));
                  const missedHighRisk = i === CATEGORY_ORDER.length - 1 && j < i && v > 0;
                  return (
                    <td
                      key={j}
                      className={`cm__cell${i === j ? ' cm__cell--diag' : ''}${missedHighRisk ? ' cm__cell--fn' : ''}`}
                      style={{ background: BLUE_RAMP[step], color: step >= 4 ? '#fff' : '#191919' }}
                      {...bind(
                        <>
                          <strong>
                            True: {CATEGORIES[CATEGORY_ORDER[i]].label}
                          </strong>
                          <div>Predicted: {CATEGORIES[CATEGORY_ORDER[j]].label}</div>
                          <div>
                            {v} samples ({(share * 100).toFixed(1)}% of row)
                            {missedHighRisk ? ' — missed high-risk' : ''}
                          </div>
                        </>,
                      )}
                    >
                      <span className="cm__count">{v}</span>
                      <span className="cm__share">{(share * 100).toFixed(0)}%</span>
                    </td>
                  );
                })}
              </tr>
            );
          })}
        </tbody>
      </table>
      </div>
      <p className="chart-note">
        Cells show counts and the share of each true category. Outlined cells in the bottom row are{' '}
        <strong>high-risk samples predicted as a lower category (false negatives)</strong>.
      </p>
      {tooltip}
    </div>
  );
}
