import type { SearchFilters as Filters, SortOption } from "../types/works";

interface Props {
  value: Filters;
  onChange: (next: Filters) => void;
}

const SUGGESTIONS = ["inteligência artificial", "mudanças climáticas", "saúde pública", "computação quântica", "educação"];

const SORTS: { value: SortOption; label: string }[] = [
  { value: "relevance", label: "Relevância" },
  { value: "cited_by_count:desc", label: "Mais citados" },
  { value: "publication_date:desc", label: "Mais recentes" },
  { value: "publication_date:asc", label: "Mais antigos" },
];

export function SearchFilters({ value, onChange }: Props) {
  const set = <K extends keyof Filters>(field: K, v: Filters[K]) => onChange({ ...value, [field]: v });

  return (
    <section className="panel filters" aria-labelledby="filters-title">
      <h2 id="filters-title" className="sr-only">
        Busca e filtros
      </h2>
      <div className="field field-grow">
        <label htmlFor="query">Buscar por tema, título ou palavra-chave</label>
        <input
          id="query"
          type="search"
          value={value.query}
          placeholder="Ex.: machine learning"
          onChange={(e) => set("query", e.target.value)}
          autoComplete="off"
        />
      </div>
      <div className="field">
        <label htmlFor="year-from">Ano inicial</label>
        <input
          id="year-from"
          type="number"
          inputMode="numeric"
          min={1500}
          max={2100}
          placeholder="Ex.: 2015"
          value={value.yearFrom}
          onChange={(e) => set("yearFrom", e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="year-to">Ano final</label>
        <input
          id="year-to"
          type="number"
          inputMode="numeric"
          min={1500}
          max={2100}
          placeholder="Ex.: 2024"
          value={value.yearTo}
          onChange={(e) => set("yearTo", e.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="sort">Ordenar por</label>
        <select id="sort" value={value.sort} onChange={(e) => set("sort", e.target.value as SortOption)}>
          {SORTS.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      <label className="checkbox">
        <input type="checkbox" checked={value.openAccessOnly} onChange={(e) => set("openAccessOnly", e.target.checked)} />
        Somente acesso aberto
      </label>
      <div className="chips" aria-label="Sugestões de busca">
        {SUGGESTIONS.map((s) => (
          <button key={s} type="button" className="chip" onClick={() => set("query", s)}>
            {s}
          </button>
        ))}
      </div>
    </section>
  );
}
