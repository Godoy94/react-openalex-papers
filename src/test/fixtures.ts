export function rawWork(overrides: Record<string, unknown> = {}) {
  return {
    id: "https://openalex.org/W1001",
    display_name: "Aprendizado profundo aplicado à saúde",
    publication_year: 2020,
    publication_date: "2020-05-10",
    cited_by_count: 1234,
    type: "article",
    doi: "https://doi.org/10.1000/abc",
    open_access: { is_oa: true, oa_status: "gold" },
    primary_location: { landing_page_url: "https://example.org/artigo", source: { display_name: "Revista Brasileira de IA" } },
    authorships: [
      { author: { display_name: "Ana Souza" } },
      { author: { display_name: "Bruno Lima" } },
      { author: { display_name: "Carla Dias" } },
      { author: { display_name: "Diego Alves" } },
    ],
    primary_topic: { display_name: "Aprendizado de máquina" },
    counts_by_year: [
      { year: 2022, cited_by_count: 300 },
      { year: 2020, cited_by_count: 50 },
      { year: 2021, cited_by_count: 120 },
    ],
    abstract_inverted_index: { Este: [0], estudo: [1], avalia: [2], modelos: [3] },
    referenced_works_count: 42,
    ...overrides,
  };
}

export const rawSecond = rawWork({
  id: "https://openalex.org/W1002",
  display_name: "Redes neurais para diagnóstico por imagem",
  publication_year: 2018,
  cited_by_count: 87,
  open_access: { is_oa: false, oa_status: "closed" },
  counts_by_year: [],
});

export function searchResponse(results: unknown[] = [rawWork(), rawSecond], count = results.length) {
  return { meta: { count }, results };
}

export function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}
