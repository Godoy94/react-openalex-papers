import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { App } from "./App";
import { jsonResponse, rawSecond, rawWork, searchResponse } from "./test/fixtures";

function mockFetch(handler?: (url: string) => Response | Promise<Response>) {
  const fn = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    if (handler) return handler(url);
    if (/\/works\/W\d+/.test(url)) return jsonResponse(rawWork({ id: url.slice(url.lastIndexOf("/") + 1) }));
    return jsonResponse(searchResponse());
  });
  vi.stubGlobal("fetch", fn);
  return fn;
}

async function renderLoaded() {
  render(<App />);
  await screen.findAllByRole("button", { name: "Aprendizado profundo aplicado à saúde" });
}

describe("OpenAlex Papers", () => {
  beforeEach(() => {
    mockFetch();
  });

  it("mostra o título e carrega os artigos da busca inicial", async () => {
    await renderLoaded();
    expect(screen.getByRole("heading", { level: 1, name: "OpenAlex Papers" })).toBeInTheDocument();
    expect(screen.getByText("Redes neurais para diagnóstico por imagem")).toBeInTheDocument();
    expect(screen.getByText("2 trabalhos encontrados")).toBeInTheDocument();
  });

  it("exibe o estado de carregamento antes da resposta", async () => {
    let resolve!: (r: Response) => void;
    mockFetch(() => new Promise<Response>((r) => (resolve = r)));
    render(<App />);
    expect(screen.getByText("Buscando artigos no OpenAlex…")).toBeInTheDocument();
    resolve(jsonResponse(searchResponse()));
    await screen.findAllByRole("button", { name: "Aprendizado profundo aplicado à saúde" });
  });

  it("mostra erro e permite tentar novamente", async () => {
    const user = userEvent.setup();
    let fail = true;
    const fn = mockFetch((url) => {
      if (/\/works\/W\d+/.test(url)) return jsonResponse(rawWork());
      if (fail) return jsonResponse({}, 500);
      return jsonResponse(searchResponse());
    });
    render(<App />);
    expect(await screen.findByRole("alert")).toHaveTextContent("HTTP 500");
    fail = false;
    await user.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await screen.findAllByRole("button", { name: "Aprendizado profundo aplicado à saúde" });
    expect(fn).toHaveBeenCalled();
  });

  it("mostra estado vazio quando não há resultados", async () => {
    mockFetch(() => jsonResponse(searchResponse([], 0)));
    render(<App />);
    expect(await screen.findByText("Nenhum artigo encontrado")).toBeInTheDocument();
    expect(screen.getByText("Selecione um artigo")).toBeInTheDocument();
  });

  it("refaz a busca ao digitar um novo termo", async () => {
    const user = userEvent.setup();
    const fn = mockFetch();
    await renderLoaded();
    const input = screen.getByLabelText("Buscar por tema, título ou palavra-chave");
    await user.clear(input);
    await user.type(input, "genômica");
    await waitFor(() => {
      expect(fn.mock.calls.some(([u]) => String(u).includes("search=gen%C3%B4mica"))).toBe(true);
    });
  });

  it("aplica o filtro de acesso aberto", async () => {
    const user = userEvent.setup();
    const fn = mockFetch();
    await renderLoaded();
    await user.click(screen.getByLabelText("Somente acesso aberto"));
    await waitFor(() => {
      expect(fn.mock.calls.some(([u]) => decodeURIComponent(String(u)).includes("is_oa:true"))).toBe(true);
    });
  });

  it("aplica o filtro por intervalo de anos", async () => {
    const user = userEvent.setup();
    const fn = mockFetch();
    await renderLoaded();
    await user.type(screen.getByLabelText("Ano inicial"), "2015");
    await user.type(screen.getByLabelText("Ano final"), "2020");
    await waitFor(() => {
      expect(fn.mock.calls.some(([u]) => decodeURIComponent(String(u)).includes("publication_year:2015-2020"))).toBe(true);
    });
  });

  it("altera a ordenação", async () => {
    const user = userEvent.setup();
    const fn = mockFetch();
    await renderLoaded();
    await user.selectOptions(screen.getByLabelText("Ordenar por"), "publication_date:desc");
    await waitFor(() => {
      expect(fn.mock.calls.some(([u]) => decodeURIComponent(String(u)).includes("sort=publication_date:desc"))).toBe(true);
    });
  });

  it("usa as sugestões de busca", async () => {
    const user = userEvent.setup();
    await renderLoaded();
    await user.click(screen.getByRole("button", { name: "computação quântica" }));
    expect(screen.getByLabelText("Buscar por tema, título ou palavra-chave")).toHaveValue("computação quântica");
  });

  it("mostra os detalhes e o gráfico de citações do primeiro artigo", async () => {
    await renderLoaded();
    const detail = screen.getByRole("article");
    expect(within(detail).getByRole("heading", { level: 2 })).toHaveTextContent("Aprendizado profundo aplicado à saúde");
    expect(await within(detail).findByText("Este estudo avalia modelos")).toBeInTheDocument();
    expect(within(detail).getByRole("img", { name: /Citações por ano/ })).toBeInTheDocument();
  });

  it("troca o artigo selecionado ao clicar em outro título", async () => {
    const user = userEvent.setup();
    mockFetch((url) => {
      if (url.endsWith("/works/W1002")) return jsonResponse(rawSecond);
      if (/\/works\/W\d+/.test(url)) return jsonResponse(rawWork());
      return jsonResponse(searchResponse());
    });
    await renderLoaded();
    await user.click(screen.getByRole("button", { name: "Redes neurais para diagnóstico por imagem" }));
    await waitFor(() => {
      expect(within(screen.getByRole("article")).getByRole("heading", { level: 2 })).toHaveTextContent("Redes neurais para diagnóstico por imagem");
    });
    expect(within(screen.getByRole("article")).getByTestId("chart-empty")).toBeInTheDocument();
  });

  it("salva e remove artigos da lista de leitura persistindo no localStorage", async () => {
    const user = userEvent.setup();
    await renderLoaded();
    await user.click(screen.getByRole("button", { name: "Salvar Aprendizado profundo aplicado à saúde na lista de leitura" }));
    const list = screen.getByRole("region", { name: /Lista de leitura/ });
    expect(within(list).getByText("Aprendizado profundo aplicado à saúde")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("openalex-papers:reading-list") ?? "[]")).toHaveLength(1);

    await user.click(within(list).getByRole("button", { name: "Remover Aprendizado profundo aplicado à saúde da lista de leitura" }));
    expect(within(list).getByText("Sua lista está vazia")).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("openalex-papers:reading-list") ?? "[]")).toHaveLength(0);
  });

  it("restaura a lista de leitura salva anteriormente", async () => {
    localStorage.setItem(
      "openalex-papers:reading-list",
      JSON.stringify([{ id: "W77", title: "Artigo salvo antes", year: 2019, citedByCount: 5, authors: [], savedAt: "" }]),
    );
    await renderLoaded();
    expect(screen.getByText("Artigo salvo antes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Exportar CSV" })).toBeInTheDocument();
  });

  it("ignora lista de leitura corrompida no localStorage", async () => {
    localStorage.setItem("openalex-papers:reading-list", "{quebrado");
    await renderLoaded();
    expect(screen.getByText("Sua lista está vazia")).toBeInTheDocument();
  });

  it("limpa a lista de leitura", async () => {
    const user = userEvent.setup();
    await renderLoaded();
    await user.click(screen.getByRole("button", { name: "Salvar Redes neurais para diagnóstico por imagem na lista de leitura" }));
    await user.click(screen.getByRole("button", { name: "Limpar" }));
    expect(screen.getByText("Sua lista está vazia")).toBeInTheDocument();
  });

  it("carrega mais artigos quando há mais resultados", async () => {
    const user = userEvent.setup();
    const fn = mockFetch((url) => {
      if (/\/works\/W\d+/.test(url)) return jsonResponse(rawWork());
      if (/[?&]page=2(&|$)/.test(url)) return jsonResponse(searchResponse([rawWork({ id: "https://openalex.org/W1003", display_name: "Terceiro artigo" })], 3));
      return jsonResponse(searchResponse(undefined, 3));
    });
    await renderLoaded();
    await user.click(screen.getByRole("button", { name: "Carregar mais artigos" }));
    expect(await screen.findByRole("button", { name: "Terceiro artigo" })).toBeInTheDocument();
    expect(fn.mock.calls.some(([u]) => /[?&]page=2(&|$)/.test(String(u)))).toBe(true);
    expect(screen.queryByRole("button", { name: "Carregar mais artigos" })).not.toBeInTheDocument();
  });

  it("mostra erro no detalhe e permite nova tentativa", async () => {
    const user = userEvent.setup();
    let failDetail = true;
    mockFetch((url) => {
      if (/\/works\/W\d+/.test(url)) return failDetail ? jsonResponse({}, 500) : jsonResponse(rawWork());
      return jsonResponse(searchResponse());
    });
    await renderLoaded();
    const detail = screen.getByRole("article");
    expect(await within(detail).findByRole("alert")).toHaveTextContent("HTTP 500");
    failDetail = false;
    await user.click(within(detail).getByRole("button", { name: "Tentar novamente" }));
    expect(await within(detail).findByText("Este estudo avalia modelos")).toBeInTheDocument();
  });
});
