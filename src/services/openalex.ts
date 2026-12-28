import type { SearchFilters, SearchResult, Work, YearCount } from "../types/works";
import { buildSearchUrl, rebuildAbstract, shortId } from "../utils/works";

export const OPENALEX_BASE = "https://api.openalex.org";

interface RawWork {
  id?: string;
  title?: string | null;
  display_name?: string | null;
  publication_year?: number | null;
  publication_date?: string | null;
  cited_by_count?: number;
  type?: string | null;
  doi?: string | null;
  open_access?: { is_oa?: boolean; oa_status?: string | null } | null;
  primary_location?: { landing_page_url?: string | null; source?: { display_name?: string | null } | null } | null;
  authorships?: { author?: { display_name?: string | null } | null }[];
  primary_topic?: { display_name?: string | null } | null;
  counts_by_year?: { year?: number; cited_by_count?: number }[];
  abstract_inverted_index?: Record<string, number[]> | null;
  referenced_works_count?: number;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export function mapWork(raw: RawWork): Work {
  const counts: YearCount[] = (raw.counts_by_year ?? [])
    .filter((c) => typeof c.year === "number")
    .map((c) => ({ year: c.year as number, citedByCount: c.cited_by_count ?? 0 }));
  return {
    id: shortId(raw.id ?? ""),
    title: raw.display_name ?? raw.title ?? "Sem título",
    year: raw.publication_year ?? null,
    date: raw.publication_date ?? null,
    citedByCount: raw.cited_by_count ?? 0,
    type: raw.type ?? null,
    isOpenAccess: Boolean(raw.open_access?.is_oa),
    oaStatus: raw.open_access?.oa_status ?? null,
    doi: raw.doi ?? null,
    landingUrl: raw.primary_location?.landing_page_url ?? raw.doi ?? null,
    source: raw.primary_location?.source?.display_name ?? null,
    authors: (raw.authorships ?? [])
      .map((a) => a.author?.display_name ?? "")
      .filter((name) => name.length > 0),
    topic: raw.primary_topic?.display_name ?? null,
    countsByYear: counts,
    abstract: rebuildAbstract(raw.abstract_inverted_index),
    referencedCount: raw.referenced_works_count ?? 0,
  };
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { signal, headers: { Accept: "application/json" } });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError("Não foi possível conectar ao OpenAlex. Verifique sua conexão.", 0);
  }
  if (response.status === 429) {
    throw new ApiError("O limite diário gratuito do OpenAlex foi atingido. Tente novamente mais tarde.", 429);
  }
  if (response.status === 404) throw new ApiError("Artigo não encontrado no OpenAlex.", 404);
  if (!response.ok) throw new ApiError(`O OpenAlex respondeu com erro (HTTP ${response.status}).`, response.status);
  return (await response.json()) as T;
}

export async function searchWorks(filters: SearchFilters, page = 1, signal?: AbortSignal): Promise<SearchResult> {
  const data = await getJson<{ meta?: { count?: number }; results?: RawWork[] }>(buildSearchUrl(filters, page), signal);
  return {
    total: data.meta?.count ?? 0,
    works: (data.results ?? []).map(mapWork),
  };
}

export async function getWork(id: string, signal?: AbortSignal): Promise<Work> {
  const data = await getJson<RawWork>(`${OPENALEX_BASE}/works/${encodeURIComponent(shortId(id))}`, signal);
  return mapWork(data);
}
