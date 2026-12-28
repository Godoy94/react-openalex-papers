import { describe, expect, it } from "vitest";
import type { ReadingItem, Work } from "../types/works";
import {
  buildSearchUrl,
  buildYearFilter,
  formatAuthors,
  formatNumber,
  isReadingItemArray,
  normalizeCounts,
  oaLabel,
  peakYear,
  readingListToCsv,
  rebuildAbstract,
  shortId,
  toggleReadingItem,
  typeLabel,
} from "./works";

const base = { query: "ia", yearFrom: "", yearTo: "", openAccessOnly: false, sort: "relevance" as const };

const work: Work = {
  id: "W1",
  title: 'Título "especial"',
  year: 2021,
  date: null,
  citedByCount: 10,
  type: "article",
  isOpenAccess: true,
  oaStatus: "gold",
  doi: null,
  landingUrl: null,
  source: null,
  authors: ["Ana"],
  topic: null,
  countsByYear: [],
  abstract: null,
  referencedCount: 0,
};

describe("utilitários de artigos", () => {
  it("reconstrói o resumo a partir do índice invertido", () => {
    expect(rebuildAbstract({ mundo: [1], Olá: [0], "científico.": [2] })).toBe("Olá mundo científico.");
  });

  it("retorna null quando não há resumo", () => {
    expect(rebuildAbstract(null)).toBeNull();
    expect(rebuildAbstract({})).toBeNull();
  });

  it("encurta o identificador do OpenAlex", () => {
    expect(shortId("https://openalex.org/W123")).toBe("W123");
    expect(shortId("W123")).toBe("W123");
  });

  it("formata números no padrão pt-BR", () => {
    expect(formatNumber(1234567)).toBe("1.234.567");
  });

  it("resume a lista de autores", () => {
    expect(formatAuthors([])).toBe("Autoria não informada");
    expect(formatAuthors(["A", "B"])).toBe("A, B");
    expect(formatAuthors(["A", "B", "C", "D", "E"])).toBe("A, B, C e mais 2");
  });

  it("monta o filtro de anos", () => {
    expect(buildYearFilter("", "")).toBeNull();
    expect(buildYearFilter("2015", "2020")).toBe("publication_year:2015-2020");
    expect(buildYearFilter("2020", "2015")).toBe("publication_year:2015-2020");
    expect(buildYearFilter("2019", "")).toBe("publication_year:>2018");
    expect(buildYearFilter("", "2010")).toBe("publication_year:<2011");
    expect(buildYearFilter("abc", "")).toBeNull();
  });

  it("monta a URL de busca com filtros e ordenação", () => {
    const url = new URL(buildSearchUrl({ ...base, yearFrom: "2015", yearTo: "2020", openAccessOnly: true, sort: "cited_by_count:desc" }, 2));
    expect(url.origin + url.pathname).toBe("https://api.openalex.org/works");
    expect(url.searchParams.get("search")).toBe("ia");
    expect(url.searchParams.get("filter")).toBe("publication_year:2015-2020,is_oa:true");
    expect(url.searchParams.get("sort")).toBe("cited_by_count:desc");
    expect(url.searchParams.get("page")).toBe("2");
    expect(url.searchParams.get("per-page")).toBe("20");
  });

  it("omite ordenação por relevância e filtros vazios", () => {
    const url = new URL(buildSearchUrl({ ...base, query: "  " }));
    expect(url.searchParams.has("sort")).toBe(false);
    expect(url.searchParams.has("filter")).toBe(false);
    expect(url.searchParams.has("search")).toBe(false);
  });

  it("ordena e preenche anos sem citações", () => {
    expect(
      normalizeCounts([
        { year: 2022, citedByCount: 5 },
        { year: 2020, citedByCount: 2 },
      ]),
    ).toEqual([
      { year: 2020, citedByCount: 2 },
      { year: 2021, citedByCount: 0 },
      { year: 2022, citedByCount: 5 },
    ]);
    expect(normalizeCounts([])).toEqual([]);
  });

  it("encontra o ano de pico", () => {
    expect(peakYear([{ year: 2020, citedByCount: 2 }, { year: 2021, citedByCount: 9 }])).toEqual({ year: 2021, citedByCount: 9 });
    expect(peakYear([])).toBeNull();
  });

  it("adiciona e remove itens da lista de leitura", () => {
    const added = toggleReadingItem([], work, new Date("2026-01-01T00:00:00Z"));
    expect(added).toHaveLength(1);
    expect(added[0].savedAt).toBe("2026-01-01T00:00:00.000Z");
    expect(toggleReadingItem(added, work)).toHaveLength(0);
  });

  it("valida a lista de leitura salva", () => {
    expect(isReadingItemArray([])).toBe(true);
    expect(isReadingItemArray([{ id: "W1", title: "x" }])).toBe(true);
    expect(isReadingItemArray([{ id: 1 }])).toBe(false);
    expect(isReadingItemArray("x")).toBe(false);
  });

  it("exporta a lista de leitura em CSV escapando aspas", () => {
    const list: ReadingItem[] = [{ id: "W1", title: 'Título "especial"', year: 2021, citedByCount: 10, authors: ["Ana"], savedAt: "" }];
    const csv = readingListToCsv(list);
    expect(csv.split("\n")[0]).toBe("id,titulo,ano,citacoes,autores,url");
    expect(csv).toContain('"Título ""especial"""');
    expect(csv).toContain("https://openalex.org/W1");
  });

  it("traduz tipos e status de acesso", () => {
    expect(typeLabel("article")).toBe("Artigo");
    expect(typeLabel(null)).toBe("Tipo não informado");
    expect(typeLabel("outro-tipo")).toBe("outro-tipo");
    expect(oaLabel("gold", true)).toBe("Acesso aberto (dourado)");
    expect(oaLabel("closed", false)).toBe("Acesso fechado");
  });
});
