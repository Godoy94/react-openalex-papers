import type { YearCount } from "../types/works";
import { formatNumber, normalizeCounts, peakYear } from "../utils/works";

interface Props {
  counts: YearCount[];
  title?: string;
}

const W = 520;
const H = 220;
const PAD = { top: 16, right: 12, bottom: 32, left: 44 };

export function CitationChart({ counts, title = "Citações por ano" }: Props) {
  const data = normalizeCounts(counts);
  if (data.length === 0) {
    return (
      <p className="muted" data-testid="chart-empty">
        Sem histórico de citações por ano para este artigo.
      </p>
    );
  }
  const max = Math.max(1, ...data.map((d) => d.citedByCount));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const step = innerW / data.length;
  const barW = Math.max(4, step * 0.66);
  const ticks = [0, 0.5, 1].map((t) => Math.round(max * t));
  const peak = peakYear(data);
  const labelEvery = Math.ceil(data.length / 8);
  const total = data.reduce((sum, d) => sum + d.citedByCount, 0);

  return (
    <figure className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}: ${formatNumber(total)} citações entre ${data[0].year} e ${data[data.length - 1].year}`}>
        {ticks.map((tick) => {
          const y = PAD.top + innerH - (tick / max) * innerH;
          return (
            <g key={tick}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y} y2={y} className="chart-grid" />
              <text x={PAD.left - 6} y={y + 4} textAnchor="end" className="chart-label">
                {formatNumber(tick)}
              </text>
            </g>
          );
        })}
        {data.map((d, i) => {
          const h = (d.citedByCount / max) * innerH;
          const x = PAD.left + i * step + (step - barW) / 2;
          const y = PAD.top + innerH - h;
          return (
            <g key={d.year}>
              <rect x={x} y={y} width={barW} height={Math.max(h, 1)} rx={3} className={`chart-bar${peak && d.year === peak.year ? " is-peak" : ""}`}>
                <title>{`${d.year}: ${formatNumber(d.citedByCount)} citações`}</title>
              </rect>
              {i % labelEvery === 0 && (
                <text x={x + barW / 2} y={H - 10} textAnchor="middle" className="chart-label">
                  {d.year}
                </text>
              )}
            </g>
          );
        })}
      </svg>
      <figcaption className="muted">
        {title}
        {peak ? ` · pico em ${peak.year} (${formatNumber(peak.citedByCount)})` : ""}
      </figcaption>
    </figure>
  );
}
