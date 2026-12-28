export interface YearCount {
  year: number;
  citedByCount: number;
}

export interface Work {
  id: string;
  title: string;
  year: number | null;
  date: string | null;
  citedByCount: number;
  type: string | null;
  isOpenAccess: boolean;
  oaStatus: string | null;
  doi: string | null;
  landingUrl: string | null;
  source: string | null;
  authors: string[];
  topic: string | null;
  countsByYear: YearCount[];
  abstract: string | null;
  referencedCount: number;
}

export type SortOption = "relevance" | "cited_by_count:desc" | "publication_date:desc" | "publication_date:asc";

export interface SearchFilters {
  query: string;
  yearFrom: string;
  yearTo: string;
  openAccessOnly: boolean;
  sort: SortOption;
}

export interface SearchResult {
  total: number;
  works: Work[];
}

export interface ReadingItem {
  id: string;
  title: string;
  year: number | null;
  citedByCount: number;
  authors: string[];
  savedAt: string;
}
