import type { Work } from "../types/works";
import { formatAuthors, formatNumber, oaLabel, typeLabel } from "../utils/works";

interface Props {
  work: Work;
  selected: boolean;
  saved: boolean;
  onSelect: (work: Work) => void;
  onToggleSave: (work: Work) => void;
}

export function WorkCard({ work, selected, saved, onSelect, onToggleSave }: Props) {
  return (
    <li className={`card work-card${selected ? " is-selected" : ""}`}>
      <div className="work-main">
        <button type="button" className="link-button work-title" onClick={() => onSelect(work)} aria-pressed={selected}>
          {work.title}
        </button>
        <p className="muted work-authors">{formatAuthors(work.authors)}</p>
        <div className="badges">
          {work.year && <span className="badge">{work.year}</span>}
          <span className="badge">{typeLabel(work.type)}</span>
          <span className={`badge ${work.isOpenAccess ? "badge-oa" : "badge-closed"}`}>
            {oaLabel(work.oaStatus, work.isOpenAccess)}
          </span>
          {work.source && <span className="badge badge-source">{work.source}</span>}
        </div>
      </div>
      <div className="work-side">
        <span className="citations" title="Total de citações">
          <strong>{formatNumber(work.citedByCount)}</strong>
          <span className="muted">citações</span>
        </span>
        <button
          type="button"
          className={`btn btn-small ${saved ? "btn-saved" : ""}`}
          aria-pressed={saved}
          aria-label={saved ? `Remover ${work.title} da lista de leitura` : `Salvar ${work.title} na lista de leitura`}
          onClick={() => onToggleSave(work)}
        >
          {saved ? "★ Salvo" : "☆ Salvar"}
        </button>
      </div>
    </li>
  );
}
