import { describe, expect, it, vi } from "vitest";
import { jsonResponse, rawWork, searchResponse } from "../test/fixtures";
import { getWork, mapWork, searchWorks } from "./openalex";

const filters = { query: "saúde", yearFrom: "", yearTo: "", openAccessOnly: false, sort: "relevance" as const };

describe("serviço OpenAlex", () => {
  it("mapeia um trabalho bruto para o modelo da aplicação", () => {
    const work = mapWork(rawWork());
    expect(work.id).toBe("W1001");
    expect(work.title).toBe("Aprendizado profundo aplicado à saúde");
    expect(work.authors).toHaveLength(4);
    expect(work.isOpenAccess).toBe(true);
    expect(work.source).toBe("Revista Brasileira de IA");
    expect(work.abstract).toBe("Este estudo avalia modelos");
    expect(work.countsByYear).toHaveLength(3);
  });

  it("usa valores padrão para campos ausentes", () => {
    const work = mapWork({ id: "https://openalex.org/W9" });
    expect(work.title).toBe("Sem título");
    expect(work.citedByCount).toBe(0);
    expect(work.authors).toEqual([]);
    expect(work.abstract).toBeNull();
  });

  it("busca trabalhos e retorna total e lista", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(searchResponse(undefined, 350)));
    vi.stubGlobal("fetch", fetchMock);
    const result = await searchWorks(filters);
    expect(result.total).toBe(350);
    expect(result.works).toHaveLength(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain("search=sa%C3%BAde");
  });

  it("busca o detalhe de um trabalho", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(rawWork()));
    vi.stubGlobal("fetch", fetchMock);
    const work = await getWork("https://openalex.org/W1001");
    expect(work.id).toBe("W1001");
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.openalex.org/works/W1001");
  });

  it("informa erro HTTP", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 500)));
    await expect(searchWorks(filters)).rejects.toThrow("HTTP 500");
  });

  it("informa limite de uso (429)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 429)));
    await expect(searchWorks(filters)).rejects.toThrow(/limite diário/);
  });

  it("informa artigo não encontrado (404)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({}, 404)));
    await expect(getWork("W0")).rejects.toThrow("não encontrado");
  });

  it("informa falha de conexão", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(searchWorks(filters)).rejects.toThrow("Não foi possível conectar");
  });
});
