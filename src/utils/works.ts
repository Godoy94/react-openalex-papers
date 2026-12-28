import type { ReadingItem, SearchFilters, Work, YearCount } from "../types/works";

const numberFormat = new Intl.NumberFormat("pt-BR");

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

export function shortId(id: string): string {
  return id.replace(/^https?:\/\/openalex\.org\//, "");
}

/** Reconstrói o resumo a partir do índice invertido do OpenAlex. */
export function rebuildAbstract(index: Record<string, number[]> | null | undefined): string | null {
  if (!index || typeof index !== "object") return null;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(index)) {
    if (!Array.isArray(positions)) continue;
    for (const pos of positions) {
      if (Number.isInteger(pos) && pos >= 0) words[pos] = word;
    }
  }
  const text = words.filter((w) => typeof w === "string").join(" ").trim();
  return text.length > 0 ? text : null;
}

export function formatAuthors(authors: string[], max = 3): string {
  if (authors.length === 0) return "Autoria não informada";
  if (authors.length <= max) return authors.join(", ");
  return `${authors.slice(0, max).join(", ")} e mais ${authors.length - max}`;
}

export function buildYearFilter(yearFrom: string, yearTo: string): string | null {
  const from = yearFrom.trim();
  const to = yearTo.trim();
  const validFrom = /^\d{4}$/.test(from);
  const validTo = /^\d{4}$/.test(to);
  if (validFrom && validTo) {
    const a = Math.min(Number(from), Number(to));
    const b = Math.max(Number(from), Number(to));
    return `publication_year:${a}-${b}`;
  }
  if (validFrom) return `publication_year:>${Number(from) - 1}`;
  if (validTo) return `publication_year:<${Number(to) + 1}`;
  return null;
}

export function buildSearchUrl(filters: SearchFilters, page = 1, perPage = 20): string {
  const params = new URLSearchParams();
  const query = filters.query.trim();
  if (query) params.set("search", query);
  const parts: string[] = [];
  const year = buildYearFilter(filters.yearFrom, filters.yearTo);
  if (year) parts.push(year);
  if (filters.openAccessOnly) parts.push("is_oa:true");
  if (parts.length > 0) params.set("filter", parts.join(","));
  if (filters.sort !== "relevance") params.set("sort", filters.sort);
  params.set("page", String(page));
  params.set("per-page", String(perPage));
  return `https://api.openalex.org/works?${params.toString()}`;
}

/** Ordena as contagens por ano em ordem crescente e preenche anos sem citações com zero. */
export function normalizeCounts(counts: YearCount[]): YearCount[] {
  const valid = counts.filter((c) => Number.isFinite(c.year) && Number.isFinite(c.citedByCount));
  if (valid.length === 0) return [];
  const map = new Map(valid.map((c) => [c.year, c.citedByCount]));
  const years = [...map.keys()];
  const min = Math.min(...years);
  const max = Math.max(...years);
  const result: YearCount[] = [];
  for (let y = min; y <= max; y++) result.push({ year: y, citedByCount: map.get(y) ?? 0 });
  return result;
}

export function peakYear(counts: YearCount[]): YearCount | null {
  if (counts.length === 0) return null;
  return counts.reduce((best, c) => (c.citedByCount > best.citedByCount ? c : best), counts[0]);
}

export function isReadingItemArray(value: unknown): value is ReadingItem[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        typeof item === "object" &&
        item !== null &&
        typeof (item as ReadingItem).id === "string" &&
        typeof (item as ReadingItem).title === "string",
    )
  );
}

export function toggleReadingItem(list: ReadingItem[], work: Work, now = new Date()): ReadingItem[] {
  if (list.some((item) => item.id === work.id)) return list.filter((item) => item.id !== work.id);
  return [
    {
      id: work.id,
      title: work.title,
      year: work.year,
      citedByCount: work.citedByCount,
      authors: work.authors,
      savedAt: now.toISOString(),
    },
    ...list,
  ];
}

export function readingListToCsv(list: ReadingItem[]): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const rows = list.map((item) =>
    [shortId(item.id), item.title, item.year ?? "", item.citedByCount, item.authors.join("; "), `https://openalex.org/${shortId(item.id)}`]
      .map((v) => escape(String(v)))
      .join(","),
  );
  return ["id,titulo,ano,citacoes,autores,url", ...rows].join("\n");
}

export const TYPE_LABELS: Record<string, string> = {
  article: "Artigo",
  book: "Livro",
  "book-chapter": "Capítulo de livro",
  preprint: "Preprint",
  dataset: "Conjunto de dados",
  dissertation: "Tese",
  review: "Revisão",
  paratext: "Paratexto",
  "conference-paper": "Artigo de conferência",
  report: "Relatório",
  editorial: "Editorial",
  letter: "Carta",
  other: "Outro",
};

export function typeLabel(type: string | null): string {
  if (!type) return "Tipo não informado";
  return TYPE_LABELS[type] ?? type;
}

export const OA_LABELS: Record<string, string> = {
  gold: "Dourado",
  green: "Verde",
  hybrid: "Híbrido",
  bronze: "Bronze",
  diamond: "Diamante",
  closed: "Fechado",
};

export function oaLabel(status: string | null, isOa: boolean): string {
  if (!isOa) return "Acesso fechado";
  return `Acesso aberto${status && OA_LABELS[status] ? ` (${OA_LABELS[status].toLowerCase()})` : ""}`;
}
