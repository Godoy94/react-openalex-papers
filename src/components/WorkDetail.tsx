import { useEffect, useState } from "react";
import { getWork } from "../services/openalex";
import type { Work } from "../types/works";
import { formatNumber, oaLabel, shortId, typeLabel } from "../utils/works";
import { CitationChart } from "./CitationChart";
import { ErrorState, LoadingState } from "./StatusViews";

interface Props {
  work: Work;
  saved: boolean;
  onToggleSave: (work: Work) => void;
}

type DetailState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; work: Work };

export function WorkDetail(props: Props) {
  // A chave reinicia o estado interno quando outro artigo é selecionado.
  return <WorkDetailContent key={props.work.id} {...props} />;
}

function WorkDetailContent({ work, saved, onToggleSave }: Props) {
  const [state, setState] = useState<DetailState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getWork(work.id, controller.signal)
      .then((full) => {
        setState({
          status: "ready",
          work: { ...full, countsByYear: full.countsByYear.length > 0 ? full.countsByYear : work.countsByYear },
        });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ status: "error", message: err instanceof Error ? err.message : "Erro ao carregar os detalhes." });
      });
    return () => controller.abort();
  }, [work, attempt]);

  const detail = state.status === "ready" ? state.work : work;

  return (
    <article className="panel detail" aria-labelledby="detail-title">
      <p className="eyebrow">Detalhes do artigo · {shortId(detail.id)}</p>
      <h2 id="detail-title">{detail.title}</h2>
      <p className="muted">{detail.authors.length > 0 ? detail.authors.join(", ") : "Autoria não informada"}</p>
      <dl className="meta-grid">
        <div>
          <dt>Ano</dt>
          <dd>{detail.year ?? "—"}</dd>
        </div>
        <div>
          <dt>Citações</dt>
          <dd>{formatNumber(detail.citedByCount)}</dd>
        </div>
        <div>
          <dt>Tipo</dt>
          <dd>{typeLabel(detail.type)}</dd>
        </div>
        <div>
          <dt>Acesso</dt>
          <dd>{oaLabel(detail.oaStatus, detail.isOpenAccess)}</dd>
        </div>
        <div>
          <dt>Veículo</dt>
          <dd>{detail.source ?? "—"}</dd>
        </div>
        <div>
          <dt>Referências</dt>
          <dd>{formatNumber(detail.referencedCount)}</dd>
        </div>
      </dl>
      {detail.topic && (
        <p>
          <span className="muted">Tópico principal: </span>
          {detail.topic}
        </p>
      )}
      <div className="detail-actions">
        <button type="button" className={`btn ${saved ? "btn-saved" : "btn-primary"}`} aria-pressed={saved} onClick={() => onToggleSave(detail)}>
          {saved ? "★ Na lista de leitura" : "☆ Salvar na lista de leitura"}
        </button>
        {detail.landingUrl && (
          <a className="btn" href={detail.landingUrl} target="_blank" rel="noreferrer">
            Abrir publicação ↗
          </a>
        )}
        <a className="btn" href={`https://openalex.org/${shortId(detail.id)}`} target="_blank" rel="noreferrer">
          Ver no OpenAlex ↗
        </a>
      </div>
      <h3>Citações por ano</h3>
      <CitationChart counts={detail.countsByYear} />
      <h3>Resumo</h3>
      {state.status === "loading" ? (
        <LoadingState label="Carregando detalhes do artigo…" rows={2} />
      ) : state.status === "error" ? (
        <ErrorState
          message={state.message}
          onRetry={() => {
            setState({ status: "loading" });
            setAttempt((a) => a + 1);
          }}
        />
      ) : (
        <p className="abstract">{detail.abstract ?? "Resumo não disponível para este artigo."}</p>
      )}
    </article>
  );
}
