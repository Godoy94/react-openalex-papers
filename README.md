# OpenAlex Papers

Explorador de **artigos científicos e citações** desenvolvido em **React 19.3.1** e **TypeScript**, consumindo a **API pública do OpenAlex** — sem necessidade de chave de API ou credenciais.

![Captura de tela do OpenAlex Papers](docs/screenshot.png)

## Funcionalidades

- **Busca por tema, título ou palavra-chave** com debounce e sugestões rápidas (inteligência artificial, mudanças climáticas, saúde pública…).
- **Filtros** por intervalo de anos (inicial e/ou final) e por **somente acesso aberto**.
- **Ordenação** por relevância, mais citados, mais recentes ou mais antigos.
- **Cartões de resultado** com autores, ano, tipo, status de acesso aberto, veículo e total de citações.
- **Detalhes do artigo** com metadados, tópico principal, links para a publicação e para o OpenAlex e resumo reconstruído a partir do índice invertido.
- **Gráfico SVG de citações por ano**, com anos sem citações preenchidos e destaque para o ano de pico.
- **Lista de leitura** salva no `localStorage`, com remoção, limpeza, soma de citações e **exportação em CSV**.
- **Paginação** com “Carregar mais artigos”.
- **Estados completos**: carregamento com skeleton, erro com botão de nova tentativa e estados vazios.

## API Pública Consumida

- **OpenAlex (sem chave)**: `https://api.openalex.org/works?search={termo}&filter=...&sort=...&per-page=20`
- **Detalhe do trabalho**: `https://api.openalex.org/works/{id}`

## Stack

- **React 19.3.1** + **TypeScript (strict)**
- **Vite 8**
- **ESLint 10** + **typescript-eslint**
- **Vitest 5** + **Testing Library** + **jsdom** (39 testes unitários e de componente com `fetch` mockado)
- **GitHub Actions CI** em Node.js 22

## Estrutura de Pastas

```text
src/
├── components/      # SearchFilters, WorkCard, WorkDetail, CitationChart (SVG), ReadingList e estados
├── hooks/           # useWorksSearch, useDebouncedValue e useLocalStorage
├── services/        # Cliente HTTP do OpenAlex
├── types/           # Tipagens de trabalhos, filtros e lista de leitura
├── utils/           # Montagem de filtros, resumo, gráfico, CSV e formatação pt-BR
├── test/            # Setup do Vitest e fixtures
├── App.tsx          # Interface principal
└── main.tsx         # Ponto de entrada
```

## Como Executar

```bash
npm install
npm run dev      # ambiente de desenvolvimento
npm run lint     # análise estática com ESLint
npm test         # testes unitários e de componente (Vitest)
npm run build    # build de produção
npm run preview  # serve o build de produção
```

## Licença

Projeto de portfólio. Dados fornecidos pelo [OpenAlex](https://openalex.org).
