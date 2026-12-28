import { useCallback, useEffect, useState } from "react";
import { searchWorks } from "../services/openalex";
import type { SearchFilters, Work } from "../types/works";

interface State {
  works: Work[];
  total: number;
  page: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
}

const initial: State = { works: [], total: 0, page: 1, loading: true, loadingMore: false, error: null };

export function useWorksSearch(filters: SearchFilters) {
  const [state, setState] = useState<State>(initial);
  const [attempt, setAttempt] = useState(0);
  const key = JSON.stringify(filters);

  useEffect(() => {
    const controller = new AbortController();
    const parsed = JSON.parse(key) as SearchFilters;
    setState((s) => ({ ...s, loading: true, error: null }));
    searchWorks(parsed, 1, controller.signal)
      .then((result) => {
        setState({ works: result.works, total: result.total, page: 1, loading: false, loadingMore: false, error: null });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setState({
          works: [],
          total: 0,
          page: 1,
          loading: false,
          loadingMore: false,
          error: error instanceof Error ? error.message : "Erro inesperado ao buscar artigos.",
        });
      });
    return () => controller.abort();
  }, [key, attempt]);

  const loadMore = useCallback(async () => {
    const nextPage = state.page + 1;
    setState((s) => ({ ...s, loadingMore: true }));
    try {
      const result = await searchWorks(JSON.parse(key) as SearchFilters, nextPage);
      setState((s) => ({ ...s, works: [...s.works, ...result.works], page: nextPage, loadingMore: false }));
    } catch (error) {
      setState((s) => ({
        ...s,
        loadingMore: false,
        error: error instanceof Error ? error.message : "Erro inesperado ao carregar mais artigos.",
      }));
    }
  }, [key, state.page]);

  const retry = useCallback(() => setAttempt((a) => a + 1), []);

  return { ...state, loadMore, retry, hasMore: state.works.length < state.total };
}
