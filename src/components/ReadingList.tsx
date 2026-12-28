import type { ReadingItem } from "../types/works";
import { formatNumber, shortId } from "../utils/works";
import { EmptyState } from "./StatusViews";

interface Props {
  items: ReadingItem[];
  onRemove: (id: string) => void;
  onClear: () => void;
  onExport: () => void;
  onSelect: (id: string) => void;
}

export function ReadingList({ items, onRemove, onClear, onExport, onSelect }: Props) {
  const totalCitations = items.reduce((sum, i) => sum + i.citedByCount, 0);
  return (
    <section className="panel reading-list" aria-labelledby="reading-title">
      <div className="panel-head">
        <h2 id="reading-title">
          Lista de leitura <span className="count-pill">{items.length}</span>
        </h2>
        {items.length > 0 && (
          <div className="inline-actions">
            <button type="button" className="btn btn-small" onClick={onExport}>
              Exportar CSV
            </button>
            <button type="button" className="btn btn-small btn-ghost" onClick={onClear}>
              Limpar
            </button>
          </div>
        )}
      </div>
      {items.length === 0 ? (
        <EmptyState title="Sua lista está vazia" description="Salve artigos para montar sua lista de leitura. Ela fica guardada neste navegador." />
      ) : (
        <>
          <p className="muted small">
            {formatNumber(totalCitations)} citações somadas · média de {formatNumber(Math.round(totalCitations / items.length))} por artigo
          </p>
          <ul className="reading-items">
            {items.map((item) => (
              <li key={item.id}>
                <button type="button" className="link-button" onClick={() => onSelect(item.id)}>
                  {item.title}
                </button>
                <span className="muted small">
                  {item.year ?? "s/ ano"} · {formatNumber(item.citedByCount)} citações · {shortId(item.id)}
                </span>
                <button type="button" className="icon-btn" aria-label={`Remover ${item.title} da lista de leitura`} onClick={() => onRemove(item.id)}>
                  ✕
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
