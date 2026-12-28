import { useMemo, useState } from "react";
import { ReadingList } from "./components/ReadingList";
import { SearchFilters } from "./components/SearchFilters";
import { EmptyState, ErrorState, LoadingState } from "./components/StatusViews";
import { WorkCard } from "./components/WorkCard";
import { WorkDetail } from "./components/WorkDetail";
import { useDebouncedValue } from "./hooks/useDebouncedValue";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { useWorksSearch } from "./hooks/useWorksSearch";
import type { ReadingItem, SearchFilters as Filters, Work } from "./types/works";
import { formatNumber, isReadingItemArray, readingListToCsv, toggleReadingItem } from "./utils/works";

const DEFAULT_FILTERS: Filters = {
  query: "inteligência artificial",
  yearFrom: "",
  yearTo: "",
  openAccessOnly: false,
  sort: "relevance",
};

function downloadCsv(content: string, filename: string) {
  const blob = new Blob([content], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function App() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const debounced = useDebouncedValue(filters, 350);
  const { works, total, loading, loadingMore, error, retry, loadMore, hasMore } = useWorksSearch(debounced);
  const [selected, setSelected] = useState<Work | null>(null);
  const [reading, setReading] = useLocalStorage<ReadingItem[]>("openalex-papers:reading-list", [], isReadingItemArray);

  const savedIds = useMemo(() => new Set(reading.map((r) => r.id)), [reading]);
  const current = selected ?? works[0] ?? null;

  const toggleSave = (work: Work) => setReading((list) => toggleReadingItem(list, work));

  const selectById = (id: string) => {
    const found = works.find((w) => w.id === id);
    if (found) {
      setSelected(found);
      return;
    }
    const item = reading.find((r) => r.id === id);
    if (!item) return;
    setSelected({
      id: item.id,
      title: item.title,
      year: item.year,
      date: null,
      citedByCount: item.citedByCount,
      type: null,
      isOpenAccess: false,
      oaStatus: null,
      doi: null,
      landingUrl: null,
      source: null,
      authors: item.authors,
      topic: null,
      countsByYear: [],
      abstract: null,
      referencedCount: 0,
    });
  };

  return (
    <div className="app">
      <header className="hero">
        <div>
          <p className="eyebrow">Portfólio · React + OpenAlex</p>
          <h1>OpenAlex Papers</h1>
          <p className="lead">Explore artigos científicos, acompanhe citações por ano e monte sua lista de leitura.</p>
        </div>
        <a className="hero-link" href="https://openalex.org" target="_blank" rel="noreferrer">
          Dados: OpenAlex ↗
        </a>
      </header>

      <SearchFilters value={filters} onChange={setFilters} />

      <main className="layout">
        <section className="results" aria-labelledby="results-title">
          <div className="panel-head">
            <h2 id="results-title">Resultados</h2>
            {!loading && !error && (
              <span className="muted" aria-live="polite">
                {formatNumber(total)} {total === 1 ? "trabalho encontrado" : "trabalhos encontrados"}
              </span>
            )}
          </div>
          {loading ? (
            <LoadingState label="Buscando artigos no OpenAlex…" rows={6} />
          ) : error && works.length === 0 ? (
            <ErrorState message={error} onRetry={retry} />
          ) : works.length === 0 ? (
            <EmptyState title="Nenhum artigo encontrado" description="Tente outro termo, amplie o intervalo de anos ou desmarque o filtro de acesso aberto." />
          ) : (
            <>
              <ul className="work-list">
                {works.map((work) => (
                  <WorkCard
                    key={work.id}
                    work={work}
                    selected={current?.id === work.id}
                    saved={savedIds.has(work.id)}
                    onSelect={setSelected}
                    onToggleSave={toggleSave}
                  />
                ))}
              </ul>
              {error && <ErrorState message={error} onRetry={loadMore} />}
              {hasMore && (
                <button type="button" className="btn load-more" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore ? "Carregando…" : "Carregar mais artigos"}
                </button>
              )}
            </>
          )}
        </section>

        <aside className="side">
          {current ? (
            <WorkDetail work={current} saved={savedIds.has(current.id)} onToggleSave={toggleSave} />
          ) : (
            <div className="panel">
              <EmptyState title="Selecione um artigo" description="Clique em um título para ver detalhes, resumo e o gráfico de citações." />
            </div>
          )}
          <ReadingList
            items={reading}
            onRemove={(id) => setReading((list) => list.filter((i) => i.id !== id))}
            onClear={() => setReading([])}
            onExport={() => downloadCsv(readingListToCsv(reading), "lista-de-leitura.csv")}
            onSelect={selectById}
          />
        </aside>
      </main>

      <footer className="footer muted">
        Dados fornecidos pelo <a href="https://docs.openalex.org" target="_blank" rel="noreferrer">OpenAlex</a>, catálogo aberto de publicações científicas.
      </footer>
    </div>
  );
}
