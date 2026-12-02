import { useMemo, useState } from "react";
import { DEMO_TODAY, communities, periodFactors, regionFactors, supplyDemandBase, territory, trackedProducers } from "../data/seed";
import { addDays, daysUntil, fmtDate, fmtDay, fmtNum, fmtTons, fmtWhen, matches, norm, plural, uid } from "../lib/format";
import { useApp, useUiState } from "../state/store";
import { useShell } from "../state/shell";
import type { AlertCategory, AlertPriority, CommunityInfo, RegionalAlert, TerritoryRow, TrackedProducer, Visit } from "../types";
import { Donut, HBarChart, SupplyDemandChart, situationOf, supplyDemandSummary } from "../ui/charts";
import type { SupplyDemandRow } from "../ui/charts";
import {
  AutoBadge,
  Button,
  Chip,
  ConfirmDialog,
  DataTable,
  DemoNote,
  Empty,
  ErrorSummary,
  Field,
  FilterBar,
  Icon,
  MetaGrid,
  Modal,
  NoResults,
  Notice,
  PageHead,
  Panel,
  PanelLink,
  ResultCount,
  Stat,
  Stepper,
  Success,
  Tabs,
  ViewToggle,
} from "../ui";

/* ------------------------------------------------------------------ */
/* Filtros e cálculos compartilhados                                    */
/* ------------------------------------------------------------------ */

const PERIODS = Object.keys(periodFactors);
const PERIOD_DAYS: Record<string, number> = { "Próximos 30 dias": 30, "Próximos 90 dias": 90, "Próximos 180 dias": 180 };
const ALL_COMM = "Todas as comunidades";
const ALL_CROP = "Todas as culturas";
const ALL_SIT = "Todas as situações";
const ALL_PRIO = "Todas as prioridades";
const COMM_OPTIONS = [ALL_COMM, ...communities.map((c) => c.name)];
const CROP_OPTIONS = [ALL_CROP, ...Array.from(new Set(territory.map((t) => t.crop)))];
const SIT_OPTIONS = [ALL_SIT, "Em colheita", "Colheita próxima", "Em desenvolvimento"];
const PRIO_OPTIONS = [ALL_PRIO, "Alta", "Média", "Baixa"];
const REGION_OPTIONS = Object.keys(regionFactors);
const ALERT_CATEGORIES: AlertCategory[] = ["Risco hídrico", "Calor", "Excesso de chuva", "Pragas", "Colheita concentrada", "Baixa demanda", "Oportunidade", "Logística"];

interface Filters {
  period: string;
  community: string;
  crop: string;
  situation: string;
  priority: string;
}

function useAterFilters() {
  const [period, setPeriod] = useUiState("ater.period", PERIODS[1]);
  const [community, setCommunity] = useUiState("ater.community", ALL_COMM);
  const [crop, setCrop] = useUiState("ater.crop", ALL_CROP);
  const [situation, setSituation] = useUiState("ater.situation", ALL_SIT);
  const [priority, setPriority] = useUiState("ater.priority", ALL_PRIO);
  const filters: Filters = { period, community, crop, situation, priority };
  const reset = () => {
    setPeriod(PERIODS[1]);
    setCommunity(ALL_COMM);
    setCrop(ALL_CROP);
    setSituation(ALL_SIT);
    setPriority(ALL_PRIO);
  };
  const active = period !== PERIODS[1] || community !== ALL_COMM || crop !== ALL_CROP || situation !== ALL_SIT || priority !== ALL_PRIO;
  return { filters, setPeriod, setCommunity, setCrop, setSituation, setPriority, reset, active };
}

function filterTerritory(f: Filters): TerritoryRow[] {
  const days = PERIOD_DAYS[f.period] ?? 90;
  return territory.filter((t) => (f.community === ALL_COMM || t.community === f.community) && (f.crop === ALL_CROP || t.crop === f.crop) && (f.situation === ALL_SIT || t.status === f.situation) && daysUntil(t.harvest) <= days);
}

function regionOf(community: string): string {
  return communities.find((c) => c.name === community)?.region ?? "Todas as regiões";
}

function supplyData(period: string, region: string, crop: string): SupplyDemandRow[] {
  const k = (regionFactors[region] ?? 1) * (periodFactors[period] ?? 1);
  return supplyDemandBase.filter((r) => crop === ALL_CROP || r.crop === crop).map((r) => ({ crop: r.crop, offer: Math.round(r.offer * k), demand: Math.round(r.demand * k) }));
}

function sumBy<T>(rows: T[], key: (r: T) => string, val: (r: T) => number) {
  const m = new Map<string, number>();
  rows.forEach((r) => m.set(key(r), (m.get(key(r)) ?? 0) + val(r)));
  return Array.from(m, ([label, value]) => ({ label, value }));
}

function FilterPanel({ s }: { s: ReturnType<typeof useAterFilters> }) {
  return (
    <FilterBar
      search=""
      onSearch={() => undefined}
      hideSearch
      onClear={s.active ? s.reset : undefined}
      filters={[
        { label: "Período", value: s.filters.period, onChange: s.setPeriod, options: PERIODS },
        { label: "Comunidade", value: s.filters.community, onChange: s.setCommunity, options: COMM_OPTIONS },
        { label: "Cultura", value: s.filters.crop, onChange: s.setCrop, options: CROP_OPTIONS },
        { label: "Situação", value: s.filters.situation, onChange: s.setSituation, options: SIT_OPTIONS },
        { label: "Prioridade", value: s.filters.priority, onChange: s.setPriority, options: PRIO_OPTIONS },
      ]}
    />
  );
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                            */
/* ------------------------------------------------------------------ */

export function AterDashboard() {
  const { go } = useShell();
  const { data, profile } = useApp();
  const s = useAterFilters();
  const f = s.filters;
  const rows = filterTerritory(f);
  const tracked = trackedProducers.filter((t) => (f.community === ALL_COMM || t.community === f.community) && (f.crop === ALL_CROP || t.crops.some((c) => norm(c).startsWith(norm(f.crop)))) && (f.priority === ALL_PRIO || t.priority === f.priority));
  const alerts = data.regionalAlerts.filter((a) => a.status !== "Arquivado" && (f.priority === ALL_PRIO || a.priority === f.priority));
  const critical = alerts.filter((a) => a.priority === "Alta");
  const totalT = rows.reduce((n, r) => n + r.volumeT, 0);
  const soon = rows.filter((r) => r.status !== "Em desenvolvimento");
  const byCrop = sumBy(rows, (r) => r.crop, (r) => r.volumeT).sort((a, b) => b.value - a.value);
  const byComm = sumBy(rows, (r) => r.community, (r) => r.volumeT).sort((a, b) => b.value - a.value);
  const harvests = [...rows].sort((a, b) => a.harvest.localeCompare(b.harvest)).slice(0, 6);
  const sd = supplyData(f.period, f.community === ALL_COMM ? "Todas as regiões" : regionOf(f.community), f.crop);
  const attention = tracked.filter((t) => t.situation !== "Em dia");
  const opps = data.regionalAlerts.filter((a) => ["Oportunidade", "Baixa demanda", "Logística"].includes(a.category) && a.status !== "Arquivado");
  const top = byCrop[0];
  return (
    <>
      <PageHead eyebrow="Painel territorial" title={`Olá, ${profile.name}`} description="Dados consolidados da agricultura familiar de Caruaru." action={<Button icon="file" onClick={() => go("relatorios")}>Relatórios e dados</Button>} />
      <FilterPanel s={s} />
      <div className="stats-grid stats-grid-6">
        <Stat icon="users" label="Produtores acompanhados" value={String(tracked.length)} detail={`${tracked.filter((t) => t.situation !== "Em dia").length} pedem atenção`} onClick={() => go("acompanhados")} />
        <Stat icon="leaf" label="Culturas mapeadas" value={String(new Set(rows.map((r) => r.crop)).size)} detail={`${soon.length} registros em colheita ou próximos`} onClick={() => go("safras-producao")} />
        <Stat icon="box" label="Volume previsto" value={fmtTons(totalT)} detail={f.period} onClick={() => go("safras-producao")} />
        <Stat icon="calendar" label="Colheitas próximas" value={String(soon.length)} detail="Em colheita ou até 30 dias" onClick={() => go("safras-producao")} />
        <Stat icon="alert" label="Alertas críticos" value={String(critical.length)} detail={critical.length ? "Prioridade alta" : "Nenhum no momento"} tone="red" onClick={() => go("regionais")} />
        <Stat icon="home" label="Comunidades ativas" value={String(new Set(rows.map((r) => r.community)).size)} detail="Com colheitas no período" onClick={() => go("comunidades")} />
      </div>
      {!rows.length && <Notice tone="warning" icon="search" title="Sem dados para estes filtros">Tente ampliar o período ou limpar os filtros.</Notice>}
      <div className="dashboard-grid">
        <Panel title="Produção por cultura" action={<PanelLink onClick={() => go("safras-producao")}>Ver detalhes</PanelLink>}>
          <Donut rows={byCrop} total={Math.round(totalT)} description={`Produção prevista por cultura, ${f.period.toLowerCase()}. Total de ${fmtNum(totalT)} toneladas.`} conclusion={top ? `${top.label} lidera a produção prevista, com ${fmtNum(top.value)} t (${Math.round((top.value / Math.max(totalT, 1)) * 100)}% do total).` : "Sem dados para os filtros selecionados."} />
        </Panel>
        <Panel title="Oferta x demanda por cultura" action={<PanelLink onClick={() => go("oferta-demanda")}>Ver detalhes</PanelLink>}>
          <SupplyDemandChart data={sd} period={f.period.toLowerCase()} />
        </Panel>
        <Panel title="Distribuição por comunidade" action={<PanelLink onClick={() => go("comunidades")}>Ver comunidades</PanelLink>}>
          {byComm.length ? <HBarChart label="Volume previsto por comunidade, em toneladas" rows={byComm} /> : <p className="panel-text">Sem dados para os filtros.</p>}
        </Panel>
        <Panel title="Calendário de colheitas" action={<PanelLink onClick={() => go("safras-producao")}>Ver tudo</PanelLink>}>
          {harvests.length ? (
            <ul className="row-list">
              {harvests.map((h) => (
                <li key={`${h.community}-${h.crop}`}>
                  <button type="button" className="row-item" onClick={() => go("comunidades", h.community)}>
                    <span className="row-icon" aria-hidden="true">
                      <Icon name="calendar" size={18} />
                    </span>
                    <span className="row-text">
                      <strong>
                        {h.crop} — {h.community}
                      </strong>
                      <small>
                        {fmtDate(h.harvest)} • {fmtTons(h.volumeT)}
                      </small>
                    </span>
                    <AutoBadge text={h.status === "Em colheita" ? "Ativa" : h.status === "Colheita próxima" ? "Prazo próximo" : "Em negociação"} />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-text">Nenhuma colheita no período.</p>
          )}
        </Panel>
        <Panel title="Pontos de atenção" action={<PanelLink onClick={() => go("regionais")}>Ver alertas</PanelLink>}>
          <ul className="row-list">
            {alerts.slice(0, 3).map((a) => (
              <li key={a.id}>
                <button type="button" className="row-item" onClick={() => go("regionais")}>
                  <span className="row-icon" aria-hidden="true">
                    <Icon name="alert" size={18} />
                  </span>
                  <span className="row-text">
                    <strong>{a.title}</strong>
                    <small>
                      {a.regions} • {a.affected} produtores
                    </small>
                  </span>
                  <AutoBadge text={a.priority} />
                </button>
              </li>
            ))}
            {attention.slice(0, 2).map((t) => (
              <li key={t.id}>
                <button type="button" className="row-item" onClick={() => go("acompanhado", t.id)}>
                  <span className="row-icon" aria-hidden="true">
                    <Icon name="user" size={18} />
                  </span>
                  <span className="row-text">
                    <strong>{t.name}</strong>
                    <small>
                      {t.community} • última visita {fmtDay(t.lastVisit)}
                    </small>
                  </span>
                  <AutoBadge text={t.situation} />
                </button>
              </li>
            ))}
          </ul>
          {!alerts.length && !attention.length && <p className="panel-text">Nenhum ponto de atenção para estes filtros.</p>}
        </Panel>
        <Panel title="Oportunidades" action={<PanelLink onClick={() => go("regionais")}>Ver alertas</PanelLink>}>
          <ul className="row-list">
            {opps.slice(0, 4).map((a) => (
              <li key={a.id}>
                <button type="button" className="row-item" onClick={() => go("regionais")}>
                  <span className="row-icon" aria-hidden="true">
                    <Icon name="chart" size={18} />
                  </span>
                  <span className="row-text">
                    <strong>{a.title}</strong>
                    <small>{a.guidance}</small>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Atividade recente" action={<PanelLink onClick={() => go("acompanhados")}>Ver produtores</PanelLink>}>
          <ul className="row-list">
            {data.activity.slice(0, 5).map((a) => (
              <li key={a.id}>
                <div className="row-item">
                  <span className="row-icon" aria-hidden="true">
                    <Icon name="clock" size={18} />
                  </span>
                  <span className="row-text">
                    <strong>{a.text}</strong>
                    <small>{fmtWhen(a.time)}</small>
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <div className="quick-actions">
        <button type="button" onClick={() => go("emitir")}>
          <Icon name="plus" />
          <span>
            <strong>Emitir alerta</strong>
            <small>Avise as comunidades</small>
          </span>
        </button>
        <button type="button" onClick={() => go("acompanhados")}>
          <Icon name="users" />
          <span>
            <strong>Registrar visita</strong>
            <small>Escolha um produtor acompanhado</small>
          </span>
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Produtores acompanhados                                              */
/* ------------------------------------------------------------------ */

const T_SIT = ["Todas as situações", "Em dia", "Visita pendente", "Atenção"];
const T_RISK = ["Todos os riscos", "Baixo", "Médio", "Alto"];
const T_SORT = ["Prioridade", "Nome (A–Z)", "Última visita (mais antiga)", "Volume previsto"];
const prioRank: Record<AlertPriority, number> = { Alta: 0, Média: 1, Baixa: 2 };

function totalVolume(t: TrackedProducer) {
  return t.plantings.reduce((s, p) => s + p.volumeT, 0);
}
function useSituation(t: TrackedProducer) {
  const { data } = useApp();
  return (data.drafts[`sit:${t.id}`] as TrackedProducer["situation"] | undefined) ?? t.situation;
}
function SituationBadge({ t }: { t: TrackedProducer }) {
  return <AutoBadge text={useSituation(t)} />;
}

export function TrackedPage() {
  const { go } = useShell();
  const { data } = useApp();
  const [q, setQ] = useUiState("trk.q", "");
  const [comm, setComm] = useUiState("trk.comm", ALL_COMM);
  const [sit, setSit] = useUiState("trk.sit", T_SIT[0]);
  const [risk, setRisk] = useUiState("trk.risk", T_RISK[0]);
  const [sort, setSort] = useUiState("trk.sort", T_SORT[0]);
  const [view, setView] = useUiState("trk.view", "cards");
  const sitOf = (t: TrackedProducer) => (data.drafts[`sit:${t.id}`] as string | undefined) ?? t.situation;
  const list = trackedProducers
    .filter((t) => matches(q, t.name, t.community, t.crops.join(" ")) && (comm === ALL_COMM || t.community === comm) && (sit === T_SIT[0] || sitOf(t) === sit) && (risk === T_RISK[0] || t.risk === risk))
    .sort((a, b) => (sort === T_SORT[0] ? prioRank[a.priority] - prioRank[b.priority] : sort === T_SORT[1] ? a.name.localeCompare(b.name) : sort === T_SORT[2] ? a.lastVisit.localeCompare(b.lastVisit) : totalVolume(b) - totalVolume(a)));
  const clear = () => {
    setQ("");
    setComm(ALL_COMM);
    setSit(T_SIT[0]);
    setRisk(T_RISK[0]);
  };
  return (
    <>
      <PageHead
        title="Produtores acompanhados"
        description="Acompanhe a produção, os riscos e a assistência técnica de cada produtor."
        action={<ViewToggle value={view} onChange={setView} options={[{ id: "cards", label: "Cards", icon: "grid" }, { id: "tabela", label: "Tabela", icon: "table" }]} />}
      />
      <FilterBar search={q} onSearch={setQ} onClear={clear} placeholder="Buscar produtor, comunidade ou cultura" filters={[{ label: "Comunidade", value: comm, onChange: setComm, options: COMM_OPTIONS }, { label: "Situação", value: sit, onChange: setSit, options: T_SIT }, { label: "Risco", value: risk, onChange: setRisk, options: T_RISK }, { label: "Ordenar por", value: sort, onChange: setSort, options: T_SORT }]} />
      <ResultCount shown={list.length} total={trackedProducers.length} noun="produtores" />
      {!list.length ? (
        <NoResults onClear={clear} />
      ) : view === "cards" ? (
        <div className="card-grid">
          {list.map((t) => (
            <article className="crop-card" key={t.id} aria-label={t.name}>
              <div className="card-body">
                <div className="card-head">
                  <span className="crop-symbol">
                    <Icon name="user" />
                  </span>
                  <div>
                    <h3>{t.name}</h3>
                    <p>{t.community}</p>
                  </div>
                  <SituationBadge t={t} />
                </div>
                <div className="tag-row">
                  {t.crops.map((c) => (
                    <Chip key={c}>{c}</Chip>
                  ))}
                </div>
                <MetaGrid items={[["Volume previsto", fmtTons(totalVolume(t))], ["Risco", t.risk], ["Última visita", fmtDate(t.lastVisit)], ["Prioridade", t.priority]]} />
              </div>
              <div className="card-actions">
                <Button onClick={() => go("acompanhado", t.id)} ariaLabel={`Ver acompanhamento: ${t.name}`}>
                  Ver acompanhamento
                </Button>
                <Button kind="secondary" onClick={() => go("visita", t.id)} ariaLabel={`Registrar visita: ${t.name}`}>
                  Registrar visita
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <DataTable
          caption="Produtores acompanhados"
          rows={list}
          rowKey={(t) => t.id}
          columns={[
            { header: "Produtor", primary: true, cell: (t) => t.name },
            { header: "Comunidade", cell: (t) => t.community },
            { header: "Culturas", cell: (t) => t.crops.join(", ") },
            { header: "Volume", cell: (t) => fmtTons(totalVolume(t)) },
            { header: "Risco", cell: (t) => <AutoBadge text={t.risk} /> },
            { header: "Situação", cell: (t) => <SituationBadge t={t} /> },
            { header: "Última visita", cell: (t) => fmtDate(t.lastVisit) },
            { header: "Ações", cell: (t) => <div className="table-actions table-actions-wrap"><button type="button" onClick={() => go("acompanhado", t.id)} aria-label={`Ver acompanhamento: ${t.name}`}>Ver</button><button type="button" onClick={() => go("visita", t.id)} aria-label={`Registrar visita: ${t.name}`}>Visita</button></div> },
          ]}
        />
      )}
    </>
  );
}

export function TrackedDetailPage() {
  const { go, id } = useShell();
  const { data, update, toast } = useApp();
  const [modal, setModal] = useState<"orientacao" | "situacao" | "resumo" | null>(null);
  const [text, setText] = useState("");
  const [situation, setSituation] = useState("Em dia");
  const t = trackedProducers.find((x) => x.id === id);
  if (!t)
    return (
      <>
        <PageHead title="Produtor não encontrado" back={() => go("acompanhados")} />
        <Empty icon="users" title="Não encontramos este acompanhamento" text="Volte para a lista e escolha outro produtor." action={<Button onClick={() => go("acompanhados")}>Ver produtores</Button>} />
      </>
    );
  const sit = (data.drafts[`sit:${t.id}`] as string | undefined) ?? t.situation;
  const extraGuidance = (data.drafts[`guid:${t.id}`] as string[] | undefined) ?? [];
  const visits = data.visits.filter((v) => v.producerId === t.id);
  const summary = [
    `Resumo de acompanhamento — ${t.name} (${t.community})`,
    `Situação: ${sit}. Risco: ${t.risk}. Última visita: ${fmtDate(t.lastVisit)}.`,
    `Culturas: ${t.crops.join(", ")}. Volume previsto: ${fmtTons(totalVolume(t))}.`,
    `Riscos: ${t.risks.join("; ")}.`,
    `Orientações: ${[...t.guidance, ...extraGuidance].join("; ")}.`,
    "Relatório preparado para demonstração.",
  ].join("\n");
  return (
    <>
      <PageHead eyebrow="Acompanhamento" title={t.name} description={`${t.community} • ${t.crops.join(", ")}`} back={() => go("acompanhados")} action={<AutoBadge text={sit} />} />
      <div className="detail-layout">
        <div className="stack">
          <section className="detail-card">
            <h2 className="section-title">Dados gerais</h2>
            <MetaGrid cols={3} items={[["Comunidade", t.community], ["Volume previsto", fmtTons(totalVolume(t))], ["Risco", t.risk], ["Prioridade", t.priority], ["Última visita", fmtDate(t.lastVisit)], ["Situação", sit]]} />
            <p className="small-note">Somente dados não sensíveis são exibidos: sem CPF, telefone ou endereço.</p>
          </section>
          <Panel title="Plantios e previsão">
            <DataTable caption="Plantios" rows={t.plantings} rowKey={(p) => p.crop} columns={[{ header: "Cultura", primary: true, cell: (p) => p.crop }, { header: "Área", cell: (p) => `${fmtNum(p.areaHa, 1)} ha` }, { header: "Volume", cell: (p) => fmtTons(p.volumeT) }, { header: "Colheita", cell: (p) => fmtDate(p.harvest) }, { header: "Estágio", cell: (p) => p.stage }]} />
          </Panel>
          <Panel title="Histórico demonstrativo de produção">
            <HBarChart label="Volume mensal em toneladas" rows={t.history.map((h) => ({ label: h.month, value: h.volumeT }))} />
          </Panel>
          <Panel title="Riscos e alertas">
            <ul className="check-list">
              {t.risks.map((r) => (
                <li key={r}>
                  <Icon name="alert" size={18} /> {r}
                </li>
              ))}
              {t.alerts.map((a) => (
                <li key={a}>
                  <Icon name="bell" size={18} /> {a}
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Assistência recente">
            <ul className="row-list">
              {[...visits.map((v) => ({ date: v.date, type: v.kind, note: v.guidance })), ...t.assistance].map((a, i) => (
                <li key={`${a.date}-${i}`}>
                  <div className="row-item">
                    <span className="row-text">
                      <strong>{a.type}</strong>
                      <small>
                        {fmtDate(a.date)} • {a.note}
                      </small>
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel title="Orientações">
            <ul className="check-list">
              {[...t.guidance, ...extraGuidance].map((g) => (
                <li key={g}>
                  <Icon name="check" size={18} /> {g}
                </li>
              ))}
            </ul>
          </Panel>
          <div className="dashboard-grid">
            <Panel title="Oportunidades">
              <ul className="check-list">
                {t.opportunities.map((o) => (
                  <li key={o}>
                    <Icon name="chart" size={18} /> {o}
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Logística disponível">
              <p className="panel-text">{t.logistics}</p>
            </Panel>
          </div>
        </div>
        <aside className="detail-side">
          <h3>Ações</h3>
          <Button icon="edit" onClick={() => go("visita", t.id)}>
            Registrar visita
          </Button>
          <Button kind="secondary" icon="message" onClick={() => { setText(""); setModal("orientacao"); }}>
            Adicionar orientação
          </Button>
          <Button kind="secondary" icon="alert" onClick={() => go("emitir", t.id)}>
            Emitir alerta
          </Button>
          <Button kind="secondary" icon="refresh" onClick={() => { setSituation(sit); setModal("situacao"); }}>
            Atualizar situação
          </Button>
          <Button kind="secondary" icon="file" onClick={() => setModal("resumo")}>
            Gerar resumo
          </Button>
        </aside>
      </div>
      {modal === "orientacao" && (
        <Modal title="Adicionar orientação" close={() => setModal(null)} initialFocusSelector="textarea">
          <Field label="Orientação para o produtor" as="textarea" required value={text} onChange={setText} rows={4} error={text.trim() ? "" : undefined} help="Escreva em linguagem simples e direta." />
          <div className="dialog-actions">
            <Button kind="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button
              disabled={!text.trim()}
              onClick={() => {
                update((d) => ({ ...d, drafts: { ...d.drafts, [`guid:${t.id}`]: [...extraGuidance, text.trim()] }, activity: [{ id: uid("ac"), time: `${DEMO_TODAY}T10:00`, text: `Orientação adicionada para ${t.name}.` }, ...d.activity] }));
                toast("Orientação adicionada.");
                setModal(null);
              }}
            >
              Salvar orientação
            </Button>
          </div>
        </Modal>
      )}
      {modal === "situacao" && (
        <Modal title="Atualizar situação" close={() => setModal(null)} size="sm" initialFocusSelector="select">
          <Field label="Situação do acompanhamento" as="select" value={situation} onChange={setSituation} options={["Em dia", "Visita pendente", "Atenção"]} />
          <div className="dialog-actions">
            <Button kind="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => {
                update((d) => ({ ...d, drafts: { ...d.drafts, [`sit:${t.id}`]: situation }, activity: [{ id: uid("ac"), time: `${DEMO_TODAY}T10:05`, text: `Situação de ${t.name} atualizada para “${situation}”.` }, ...d.activity] }));
                toast("Situação atualizada.");
                setModal(null);
              }}
            >
              Salvar situação
            </Button>
          </div>
        </Modal>
      )}
      {modal === "resumo" && (
        <Modal title="Resumo do acompanhamento" close={() => setModal(null)}>
          <Notice tone="info" icon="info">Resumo preparado para demonstração. Nenhum arquivo é gerado ou baixado.</Notice>
          <pre className="summary-pre">{summary}</pre>
          <div className="dialog-actions">
            <Button
              kind="secondary"
              icon="copy"
              onClick={() => {
                navigator.clipboard?.writeText(summary).then(
                  () => toast("Resumo copiado."),
                  () => toast("Não foi possível copiar automaticamente. Selecione o texto e copie.", "warning"),
                );
              }}
            >
              Copiar texto
            </Button>
            <Button onClick={() => setModal(null)}>Fechar</Button>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Registrar visita                                                     */
/* ------------------------------------------------------------------ */

interface VisitForm {
  producerId: string;
  property: string;
  date: string;
  kind: string;
  crop: string;
  stage: string;
  situation: string;
  risk: string;
  guidance: string;
  nextSteps: string;
  returnDate: string;
}

export function VisitPage() {
  const { go, id } = useShell();
  const { update, toast } = useApp();
  const first = trackedProducers.find((t) => t.id === id) ?? trackedProducers[0];
  const [step, setStep] = useState(1);
  const [done, setDone] = useState<Visit | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [f, setF] = useState<VisitForm>({ producerId: first.id, property: `Propriedade de ${first.name}`, date: DEMO_TODAY, kind: "Visita técnica", crop: first.plantings[0]?.crop ?? "", stage: first.plantings[0]?.stage ?? "", situation: "Em dia", risk: first.risk, guidance: "", nextSteps: "", returnDate: addDays(DEMO_TODAY, 14) });
  const producer = trackedProducers.find((t) => t.id === f.producerId) ?? first;
  const set = (k: keyof VisitForm) => (v: string) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const changeProducer = (pid: string) => {
    const t = trackedProducers.find((x) => x.id === pid)!;
    setF((x) => ({ ...x, producerId: pid, property: `Propriedade de ${t.name}`, crop: t.plantings[0]?.crop ?? "", stage: t.plantings[0]?.stage ?? "", risk: t.risk }));
  };
  const steps = [
    { title: "Produtor e atendimento", description: "Quem e quando" },
    { title: "Situação da produção", description: "Cultura e risco" },
    { title: "Próximos passos", description: "Retorno e revisão" },
  ];
  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 1) {
      if (!f.property.trim()) e.property = "Informe a propriedade visitada.";
      if (!f.date) e.date = "Informe a data da visita.";
    }
    if (s === 2) {
      if (!f.stage.trim()) e.stage = "Informe o estágio da cultura.";
      if (!f.guidance.trim()) e.guidance = "Escreva a orientação dada ao produtor.";
    }
    if (s === 3) {
      if (!f.nextSteps.trim()) e.nextSteps = "Informe os próximos passos combinados.";
      if (!f.returnDate) e.returnDate = "Informe a data de retorno.";
    }
    setErrors(e);
    return !Object.values(e).some(Boolean);
  };
  const save = () => {
    if (!validate(3)) return;
    const v: Visit = { id: uid("v"), producerId: producer.id, producerName: producer.name, property: f.property, date: f.date, kind: f.kind, crop: f.crop, stage: f.stage, situation: f.situation, risk: f.risk, guidance: f.guidance, nextSteps: f.nextSteps, returnDate: f.returnDate };
    update((d) => ({ ...d, visits: [v, ...d.visits], activity: [{ id: uid("ac"), time: `${DEMO_TODAY}T11:00`, text: `Visita registrada: ${producer.name} (${producer.community}).` }, ...d.activity] }));
    setDone(v);
    toast("Visita registrada no histórico desta sessão.");
  };
  if (done)
    return (
      <Success title="Visita registrada!" text={`A visita a ${done.producerName} foi adicionada ao histórico de assistência. Retorno previsto para ${fmtDate(done.returnDate)}.`} action={<><Button onClick={() => go("acompanhado", done.producerId)}>Ver acompanhamento</Button><Button kind="secondary" onClick={() => go("acompanhados")}>Voltar à lista</Button></>} />
    );
  const cropOptions = producer.plantings.map((p) => p.crop);
  return (
    <>
      <PageHead title="Registrar visita" description="Registre o atendimento técnico para manter o histórico do produtor." back={() => go(id ? "acompanhado" : "acompanhados", id)} />
      <Stepper steps={steps} current={step} label="Etapas do registro de visita" />
      <div className="form-layout">
        <section className="form-card">
          <h2>{steps[step - 1].title}</h2>
          <p className="form-lead">{["Escolha o produtor e informe os dados do atendimento.", "Descreva a cultura, o estágio, a situação e a orientação dada.", "Combine os próximos passos e revise antes de salvar."][step - 1]}</p>
          <ErrorSummary errors={Object.values(errors).filter(Boolean)} />
          <div className="form-grid">
            {step === 1 && (
              <>
                <Field label="Produtor" required as="select" value={f.producerId} onChange={changeProducer} options={trackedProducers.map((t) => ({ value: t.id, label: `${t.name} — ${t.community}` }))} />
                <Field label="Propriedade" required value={f.property} onChange={set("property")} error={errors.property} />
                <Field label="Data da visita" required type="date" value={f.date} onChange={set("date")} error={errors.date} />
                <Field label="Tipo de atendimento" as="select" value={f.kind} onChange={set("kind")} options={["Visita técnica", "Orientação por telefone", "Reunião com associados"]} />
              </>
            )}
            {step === 2 && (
              <>
                <Field label="Cultura" as="select" value={f.crop} onChange={set("crop")} options={cropOptions.length ? cropOptions : [f.crop || "Não informada"]} />
                <Field label="Estágio da cultura" required value={f.stage} onChange={set("stage")} error={errors.stage} example="Floração" />
                <Field label="Situação encontrada" as="select" value={f.situation} onChange={set("situation")} options={["Em dia", "Atenção", "Problema identificado"]} />
                <Field label="Risco" as="select" value={f.risk} onChange={set("risk")} options={["Baixo", "Médio", "Alto"]} />
                <div className="full">
                  <Field label="Orientação dada" required as="textarea" rows={3} value={f.guidance} onChange={set("guidance")} error={errors.guidance} />
                </div>
              </>
            )}
            {step === 3 && (
              <>
                <div className="full">
                  <Field label="Próximos passos" required as="textarea" rows={3} value={f.nextSteps} onChange={set("nextSteps")} error={errors.nextSteps} />
                </div>
                <Field label="Data de retorno" required type="date" value={f.returnDate} onChange={set("returnDate")} error={errors.returnDate} />
                <div className="full">
                  <dl className="review-list">
                    {([["Produtor", producer.name], ["Propriedade", f.property], ["Data", fmtDate(f.date)], ["Atendimento", f.kind], ["Cultura", `${f.crop} — ${f.stage}`], ["Situação e risco", `${f.situation} • risco ${f.risk.toLowerCase()}`]] as const).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </>
            )}
          </div>
          <div className="form-actions">
            <span />
            <div>
              {step > 1 && (
                <Button kind="secondary" onClick={() => setStep(step - 1)}>
                  Voltar
                </Button>
              )}
              {step < 3 ? <Button onClick={() => validate(step) && setStep(step + 1)}>Continuar</Button> : <Button onClick={save}>Salvar visita</Button>}
            </div>
          </div>
        </section>
        <aside className="tip-card">
          <span>
            <Icon name="edit" />
          </span>
          <h3>Dica simples</h3>
          <p>Registre orientações em frases curtas. O produtor poderá consultá-las depois.</p>
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Safras e produção                                                    */
/* ------------------------------------------------------------------ */

export function ProductionPage() {
  const { go } = useShell();
  const s = useAterFilters();
  const [view, setView] = useUiState("prodn.view", "tabela");
  const rows = filterTerritory(s.filters).sort((a, b) => a.harvest.localeCompare(b.harvest));
  const total = rows.reduce((n, r) => n + r.volumeT, 0);
  const byCrop = sumBy(rows, (r) => r.crop, (r) => r.volumeT).sort((a, b) => b.value - a.value);
  return (
    <>
      <PageHead title="Safras e produção" description="Produção prevista por comunidade e cultura, com datas de colheita." action={<ViewToggle value={view} onChange={setView} options={[{ id: "tabela", label: "Tabela", icon: "table" }, { id: "cards", label: "Cards", icon: "grid" }]} />} />
      <FilterPanel s={s} />
      <div className="stats-grid">
        <Stat icon="box" label="Volume previsto" value={fmtTons(total)} detail={s.filters.period} />
        <Stat icon="users" label="Produtores" value={fmtNum(rows.reduce((n, r) => n + r.producers, 0))} detail="Somados nos registros" />
        <Stat icon="leaf" label="Culturas" value={String(byCrop.length)} detail="No filtro atual" />
      </div>
      <ResultCount shown={rows.length} total={territory.length} noun="registros" />
      {!rows.length ? (
        <NoResults onClear={s.reset} />
      ) : (
        <>
          {view === "tabela" ? (
            <DataTable
              caption="Produção prevista por comunidade e cultura"
              rows={rows}
              rowKey={(r) => `${r.community}-${r.crop}`}
              columns={[
                { header: "Comunidade", primary: true, cell: (r) => r.community },
                { header: "Cultura", cell: (r) => r.crop },
                { header: "Produtores", cell: (r) => r.producers },
                { header: "Volume", cell: (r) => fmtTons(r.volumeT) },
                { header: "Colheita", cell: (r) => fmtDate(r.harvest) },
                { header: "Situação", cell: (r) => <AutoBadge text={r.status === "Em colheita" ? "Ativa" : r.status === "Colheita próxima" ? "Prazo próximo" : "Em negociação"} /> },
                { header: "Detalhe", cell: (r) => <div className="table-actions"><button type="button" onClick={() => go("comunidades", r.community)} aria-label={`Ver comunidade ${r.community}`}>Ver comunidade</button></div> },
              ]}
            />
          ) : (
            <div className="card-grid">
              {rows.map((r) => (
                <article className="crop-card" key={`${r.community}-${r.crop}`}>
                  <div className="card-body">
                    <div className="card-head">
                      <span className="crop-symbol">
                        <Icon name="leaf" />
                      </span>
                      <div>
                        <h3>{r.crop}</h3>
                        <p>{r.community}</p>
                      </div>
                    </div>
                    <MetaGrid items={[["Volume", fmtTons(r.volumeT)], ["Produtores", String(r.producers)], ["Colheita", fmtDate(r.harvest)], ["Situação", r.status]]} />
                  </div>
                  <div className="card-actions">
                    <Button kind="secondary" onClick={() => go("comunidades", r.community)}>
                      Ver comunidade
                    </Button>
                  </div>
                </article>
              ))}
            </div>
          )}
          <Panel title="Produção por cultura">
            <Donut rows={byCrop} total={Math.round(total)} description={`Produção prevista por cultura nos filtros atuais. Total de ${fmtNum(total)} toneladas.`} conclusion={byCrop[0] ? `${byCrop[0].label} é a cultura com maior volume previsto: ${fmtNum(byCrop[0].value)} t.` : ""} />
          </Panel>
        </>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Oferta e demanda                                                     */
/* ------------------------------------------------------------------ */

export function SupplyDemandPage() {
  const [region, setRegion] = useUiState("sd.region", REGION_OPTIONS[0]);
  const [period, setPeriod] = useUiState("sd.period", PERIODS[1]);
  const [crop, setCrop] = useUiState("sd.crop", ALL_CROP);
  const data = supplyData(period, region, crop);
  const totalOffer = data.reduce((n, r) => n + r.offer, 0);
  const totalDemand = data.reduce((n, r) => n + r.demand, 0);
  const excess = data.filter((r) => r.offer > r.demand).reduce((n, r) => n + (r.offer - r.demand), 0);
  const lack = data.filter((r) => r.demand > r.offer).reduce((n, r) => n + (r.demand - r.offer), 0);
  const cropOptions = [ALL_CROP, ...supplyDemandBase.map((r) => r.crop)];
  const regionRows = REGION_OPTIONS.filter((r) => r !== "Todas as regiões").map((r) => {
    const d = supplyData(period, r, crop);
    const o = d.reduce((n, x) => n + x.offer, 0);
    const dm = d.reduce((n, x) => n + x.demand, 0);
    return { region: r, offer: o, demand: dm };
  });
  const periodRows = PERIODS.map((p) => {
    const d = supplyData(p, region, crop);
    return { period: p, offer: d.reduce((n, x) => n + x.offer, 0), demand: d.reduce((n, x) => n + x.demand, 0) };
  });
  const plain = `${supplyDemandSummary(data)} No total, a oferta é de ${fmtNum(totalOffer)} t e a demanda de ${fmtNum(totalDemand)} t (${period.toLowerCase()}, ${region.toLowerCase()}).`;
  return (
    <>
      <PageHead title="Oferta e demanda" description="Compare o que será produzido com o que compradores procuram." />
      <FilterBar search="" onSearch={() => undefined} hideSearch filters={[{ label: "Região", value: region, onChange: setRegion, options: REGION_OPTIONS }, { label: "Período", value: period, onChange: setPeriod, options: PERIODS }, { label: "Cultura", value: crop, onChange: setCrop, options: cropOptions }]} onClear={() => { setRegion(REGION_OPTIONS[0]); setPeriod(PERIODS[1]); setCrop(ALL_CROP); }} />
      <div className="stats-grid">
        <Stat icon="box" label="Oferta" value={`${fmtNum(totalOffer)} t`} detail="Prevista no período" />
        <Stat icon="search" label="Demanda" value={`${fmtNum(totalDemand)} t`} detail="Cadastrada por compradores" />
        <Stat icon="chart" label="Saldo" value={`${totalOffer - totalDemand > 0 ? "+" : ""}${fmtNum(totalOffer - totalDemand)} t`} detail={totalOffer >= totalDemand ? "Oferta acima da demanda" : "Demanda acima da oferta"} />
        <Stat icon="alert" label="Falta" value={`${fmtNum(lack)} t`} detail="Culturas com demanda maior" tone="red" />
        <Stat icon="leaf" label="Excesso" value={`${fmtNum(excess)} t`} detail="Culturas com oferta maior" tone="yellow" />
      </div>
      <Panel title="Oferta x demanda por cultura">
        <SupplyDemandChart data={data} period={`${period.toLowerCase()}, ${region.toLowerCase()}`} />
      </Panel>
      <Panel title="Em linguagem simples">
        <p className="plain-summary">{plain}</p>
      </Panel>
      <div className="dashboard-grid">
        <Panel title="Saldo por região">
          <DataTable caption="Saldo por região" rows={regionRows} rowKey={(r) => r.region} columns={[{ header: "Região", primary: true, cell: (r) => r.region }, { header: "Oferta", cell: (r) => `${fmtNum(r.offer)} t` }, { header: "Demanda", cell: (r) => `${fmtNum(r.demand)} t` }, { header: "Saldo", cell: (r) => `${r.offer - r.demand > 0 ? "+" : ""}${fmtNum(r.offer - r.demand)} t` }, { header: "Situação", cell: (r) => situationOf(r.offer, r.demand) }]} />
        </Panel>
        <Panel title="Saldo por período">
          <DataTable caption="Saldo por período" rows={periodRows} rowKey={(r) => r.period} columns={[{ header: "Período", primary: true, cell: (r) => r.period }, { header: "Oferta", cell: (r) => `${fmtNum(r.offer)} t` }, { header: "Demanda", cell: (r) => `${fmtNum(r.demand)} t` }, { header: "Saldo", cell: (r) => `${r.offer - r.demand > 0 ? "+" : ""}${fmtNum(r.offer - r.demand)} t` }, { header: "Situação", cell: (r) => situationOf(r.offer, r.demand) }]} />
        </Panel>
      </div>
      <DemoNote>Valores demonstrativos, calculados a partir de dados de exemplo.</DemoNote>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Alertas regionais                                                    */
/* ------------------------------------------------------------------ */

export function RegionalAlertsPage() {
  const { go } = useShell();
  const { data, update, toast } = useApp();
  const [tab, setTab] = useUiState("ra.tab", "Novo");
  const [cat, setCat] = useUiState("ra.cat", "Todas as categorias");
  const [q, setQ] = useUiState("ra.q", "");
  const [detail, setDetail] = useState<RegionalAlert | null>(null);
  const [guide, setGuide] = useState<RegionalAlert | null>(null);
  const [guideText, setGuideText] = useState("");
  const [archive, setArchive] = useState<RegionalAlert | null>(null);
  const setStatus = (id: string, status: RegionalAlert["status"]) => update((d) => ({ ...d, regionalAlerts: d.regionalAlerts.map((a) => (a.id === id ? { ...a, status } : a)) }));
  const list = data.regionalAlerts.filter((a) => (tab === "todos" || a.status === tab) && (cat === "Todas as categorias" || a.category === cat) && matches(q, a.title, a.regions, a.text));
  const count = (s: string) => data.regionalAlerts.filter((a) => a.status === s).length;
  return (
    <>
      <PageHead title="Alertas regionais" description="Avisos para comunidades do território, por categoria e prioridade." action={<Button icon="plus" onClick={() => go("emitir")}>Emitir alerta</Button>} />
      <Tabs label="Situação dos alertas" value={tab} onChange={setTab} items={[{ id: "Novo", label: "Novos", count: count("Novo") }, { id: "Acompanhado", label: "Acompanhados", count: count("Acompanhado") }, { id: "Arquivado", label: "Arquivados", count: count("Arquivado") }, { id: "todos", label: "Todos", count: data.regionalAlerts.length }]} />
      <FilterBar search={q} onSearch={setQ} placeholder="Buscar alerta ou região" onClear={() => { setQ(""); setCat("Todas as categorias"); }} filters={[{ label: "Categoria", value: cat, onChange: setCat, options: ["Todas as categorias", ...ALERT_CATEGORIES] }]} />
      {list.length ? (
        <div className="region-alerts">
          {list.map((a) => (
            <article key={a.id} className={`region-alert p-${a.priority} ${a.status === "Arquivado" ? "archived" : ""}`} aria-label={a.title}>
              <div className="region-alert-head">
                <AutoBadge text={a.priority} />
                <Chip>{a.category}</Chip>
                <AutoBadge text={a.status} />
                <span className="alert-meta">{fmtDate(a.date)}</span>
              </div>
              <h3>{a.title}</h3>
              <p>{a.text}</p>
              <p>
                <strong>Região:</strong> {a.regions} • <strong>{a.affected}</strong> produtores afetados
              </p>
              <div className="card-actions compact">
                <Button onClick={() => setDetail(a)} ariaLabel={`Ver detalhes: ${a.title}`}>
                  Ver detalhes
                </Button>
                {a.status === "Novo" && (
                  <Button kind="secondary" onClick={() => { setStatus(a.id, "Acompanhado"); toast("Alerta marcado como acompanhado."); }} ariaLabel={`Marcar como acompanhado: ${a.title}`}>
                    Marcar como acompanhado
                  </Button>
                )}
                <Button kind="secondary" onClick={() => { setGuide(a); setGuideText(a.guidance); }} ariaLabel={`Emitir orientação: ${a.title}`}>
                  Emitir orientação
                </Button>
                {a.status === "Arquivado" ? (
                  <Button kind="ghost" icon="refresh" onClick={() => { setStatus(a.id, "Novo"); toast("Alerta reativado.", "info"); }}>
                    Reativar
                  </Button>
                ) : (
                  <Button kind="ghost" icon="archive" onClick={() => setArchive(a)} ariaLabel={`Arquivar: ${a.title}`}>
                    Arquivar
                  </Button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <Empty icon="bell" title="Nenhum alerta aqui" text="Mude a aba ou a categoria, ou emita um novo alerta." action={<Button onClick={() => go("emitir")}>Emitir alerta</Button>} />
      )}
      {detail && (
        <Modal title={detail.title} close={() => setDetail(null)}>
          <MetaGrid items={[["Categoria", detail.category], ["Prioridade", detail.priority], ["Regiões", detail.regions], ["Produtores afetados", String(detail.affected)], ["Data", fmtDate(detail.date)], ["Situação", detail.status], ...(detail.channels ? ([["Canais", detail.channels.join(", ")]] as [string, string][]) : [])]} />
          <h3 className="modal-sub">Situação</h3>
          <p>{detail.text}</p>
          <h3 className="modal-sub">Orientação</h3>
          <p>{detail.guidance}</p>
          <div className="dialog-actions">
            <Button onClick={() => setDetail(null)}>Fechar</Button>
          </div>
        </Modal>
      )}
      {guide && (
        <Modal title="Emitir orientação" close={() => setGuide(null)} initialFocusSelector="textarea">
          <p className="modal-lead">{guide.title}</p>
          <Field label="Orientação para os produtores" as="textarea" rows={4} required value={guideText} onChange={setGuideText} />
          <div className="dialog-actions">
            <Button kind="secondary" onClick={() => setGuide(null)}>
              Cancelar
            </Button>
            <Button
              disabled={!guideText.trim()}
              onClick={() => {
                update((d) => ({ ...d, regionalAlerts: d.regionalAlerts.map((a) => (a.id === guide.id ? { ...a, guidance: guideText.trim(), status: a.status === "Novo" ? "Acompanhado" : a.status } : a)), activity: [{ id: uid("ac"), time: `${DEMO_TODAY}T12:00`, text: `Orientação emitida: ${guide.title}.` }, ...d.activity] }));
                toast("Orientação emitida e registrada na atividade (demonstração).");
                setGuide(null);
              }}
            >
              Emitir orientação
            </Button>
          </div>
        </Modal>
      )}
      {archive && (
        <ConfirmDialog
          title="Arquivar alerta?"
          text={`“${archive.title}” sairá da lista de alertas ativos. Você pode reativá-lo na aba Arquivados.`}
          confirmLabel="Arquivar"
          onCancel={() => setArchive(null)}
          onConfirm={() => {
            setStatus(archive.id, "Arquivado");
            toast("Alerta arquivado.", "info");
            setArchive(null);
          }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Emitir alerta                                                        */
/* ------------------------------------------------------------------ */

export function IssueAlertPage() {
  const { go, id } = useShell();
  const { update, toast } = useApp();
  const producer = trackedProducers.find((t) => t.id === id);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState<RegionalAlert | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [category, setCategory] = useState<AlertCategory>("Risco hídrico");
  const [priority, setPriority] = useState<AlertPriority>("Média");
  const [regions, setRegions] = useState<string[]>(producer ? [producer.community] : []);
  const [channels, setChannels] = useState<string[]>(["Aplicativo"]);
  const [crops, setCrops] = useState("");
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [guidance, setGuidance] = useState("");
  const toggle = (list: string[], v: string, set: (l: string[]) => void) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const steps = [
    { title: "Tipo e prioridade", description: "Sobre o quê" },
    { title: "Público", description: "Quem recebe" },
    { title: "Conteúdo e revisão", description: "Mensagem" },
  ];
  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 2) {
      if (!regions.length) e.regions = "Escolha pelo menos uma comunidade para receber o alerta.";
      if (!channels.length) e.channels = "Escolha pelo menos um canal de envio.";
    }
    if (s === 3) {
      if (!title.trim()) e.title = "Informe um título curto para o alerta.";
      if (!text.trim()) e.text = "Descreva a situação em linguagem simples.";
      if (!guidance.trim()) e.guidance = "Escreva o que os produtores devem fazer.";
    }
    setErrors(e);
    return !Object.values(e).some(Boolean);
  };
  const publish = () => {
    if (!validate(3)) return;
    const affected = communities.filter((c) => regions.includes(c.name)).reduce((n, c) => n + c.producers, 0);
    const a: RegionalAlert = { id: uid("ra"), category, priority, title: title.trim(), regions: regions.join(", "), affected, text: text.trim(), guidance: guidance.trim(), date: DEMO_TODAY, status: "Novo", channels, crops: crops.trim() || undefined };
    update((d) => ({ ...d, regionalAlerts: [a, ...d.regionalAlerts], activity: [{ id: uid("ac"), time: `${DEMO_TODAY}T09:30`, text: `Alerta emitido: ${a.title}.` }, ...d.activity] }));
    setDone(a);
    toast("Alerta emitido e adicionado à lista (demonstração).");
  };
  if (done)
    return <Success title="Alerta emitido!" text="O novo alerta já aparece em Alertas regionais. Neste protótipo, nenhuma mensagem real é enviada." action={<><Button onClick={() => go("regionais")}>Ver alertas regionais</Button><Button kind="secondary" onClick={() => go("dashboard")}>Voltar à visão geral</Button></>} />;
  return (
    <>
      <PageHead title="Emitir alerta" description={producer ? `Alerta relacionado a ${producer.name}.` : "Avise comunidades sobre riscos, oportunidades e orientações."} back={() => go(producer ? "acompanhado" : "regionais", producer?.id)} />
      <Stepper steps={steps} current={step} label="Etapas do alerta" />
      <div className="form-layout">
        <section className="form-card">
          <h2>{steps[step - 1].title}</h2>
          <p className="form-lead">{["Escolha a categoria e o quanto é urgente.", "Escolha quem deve receber e por quais canais.", "Escreva a mensagem e revise antes de emitir."][step - 1]}</p>
          <ErrorSummary errors={Object.values(errors).filter(Boolean)} />
          <div className="form-grid">
            {step === 1 && (
              <>
                <Field label="Categoria" required as="select" value={category} onChange={(v) => setCategory(v as AlertCategory)} options={ALERT_CATEGORIES} />
                <Field label="Prioridade" required as="select" value={priority} onChange={(v) => setPriority(v as AlertPriority)} options={["Alta", "Média", "Baixa"]} help="Alta: exige ação rápida." />
              </>
            )}
            {step === 2 && (
              <>
                <fieldset className="full check-fieldset">
                  <legend>Comunidades que recebem o alerta (obrigatório)</legend>
                  <div className="check-grid">
                    {communities.map((c) => (
                      <label className="check-row" key={c.name}>
                        <input type="checkbox" checked={regions.includes(c.name)} onChange={() => { toggle(regions, c.name, setRegions); setErrors({}); }} />
                        <span>
                          {c.name} <small>({c.producers} produtores)</small>
                        </span>
                      </label>
                    ))}
                  </div>
                  {errors.regions && <small className="field-message error-message" role="alert"><Icon name="alert" size={16} /> {errors.regions}</small>}
                </fieldset>
                <fieldset className="full check-fieldset">
                  <legend>Canais de envio (demonstrativos)</legend>
                  <div className="check-grid">
                    {["Aplicativo", "Mensagem de texto", "E-mail"].map((c) => (
                      <label className="check-row" key={c}>
                        <input type="checkbox" checked={channels.includes(c)} onChange={() => { toggle(channels, c, setChannels); setErrors({}); }} />
                        <span>{c}</span>
                      </label>
                    ))}
                  </div>
                  {errors.channels && <small className="field-message error-message" role="alert"><Icon name="alert" size={16} /> {errors.channels}</small>}
                </fieldset>
                <Field label="Culturas atingidas (opcional)" value={crops} onChange={setCrops} example="Tomate, feijão" />
              </>
            )}
            {step === 3 && (
              <>
                <div className="full">
                  <Field label="Título" required value={title} onChange={(v) => { setTitle(v); setErrors({}); }} error={errors.title} example="Onda de calor prevista" />
                </div>
                <div className="full">
                  <Field label="Descrição da situação" required as="textarea" rows={3} value={text} onChange={(v) => { setText(v); setErrors({}); }} error={errors.text} />
                </div>
                <div className="full">
                  <Field label="Orientação aos produtores" required as="textarea" rows={3} value={guidance} onChange={(v) => { setGuidance(v); setErrors({}); }} error={errors.guidance} />
                </div>
                <div className="full">
                  <dl className="review-list">
                    {([["Categoria", category], ["Prioridade", priority], ["Comunidades", regions.join(", ") || "—"], ["Canais", channels.join(", ") || "—"]] as const).map(([k, v]) => (
                      <div key={k}>
                        <dt>{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </>
            )}
          </div>
          <div className="form-actions">
            <span />
            <div>
              {step > 1 && (
                <Button kind="secondary" onClick={() => setStep(step - 1)}>
                  Voltar
                </Button>
              )}
              {step < 3 ? <Button onClick={() => validate(step) && setStep(step + 1)}>Continuar</Button> : <Button onClick={publish}>Emitir alerta</Button>}
            </div>
          </div>
        </section>
        <aside className="tip-card">
          <span>
            <Icon name="bell" />
          </span>
          <h3>Dica simples</h3>
          <p>Use frases curtas e diga claramente o que fazer. Evite termos técnicos.</p>
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Relatórios e dados                                                   */
/* ------------------------------------------------------------------ */

const REPORT_TYPES = ["Produção prevista", "Oferta e demanda", "Alertas regionais", "Visitas e assistência"];

export function ReportsPage() {
  const { data, update, toast } = useApp();
  const [type, setType] = useUiState("rep.type", REPORT_TYPES[0]);
  const s = useAterFilters();
  const f = s.filters;
  const [prepared, setPrepared] = useUiState<string | null>("rep.prepared", null);
  const rows = filterTerritory(f);
  const total = rows.reduce((n, r) => n + r.volumeT, 0);
  const sd = supplyData(f.period, f.community === ALL_COMM ? "Todas as regiões" : regionOf(f.community), f.crop);
  const alerts = data.regionalAlerts.filter((a) => a.status !== "Arquivado");
  const indicators: [string, string][] = useMemo(() => {
    if (type === REPORT_TYPES[0]) return [["Volume previsto", fmtTons(total)], ["Culturas", String(new Set(rows.map((r) => r.crop)).size)], ["Comunidades", String(new Set(rows.map((r) => r.community)).size)], ["Produtores", fmtNum(rows.reduce((n, r) => n + r.producers, 0))]];
    if (type === REPORT_TYPES[1]) return [["Oferta", `${fmtNum(sd.reduce((n, r) => n + r.offer, 0))} t`], ["Demanda", `${fmtNum(sd.reduce((n, r) => n + r.demand, 0))} t`], ["Culturas com falta", String(sd.filter((r) => r.demand > r.offer).length)], ["Culturas com excesso", String(sd.filter((r) => r.offer > r.demand).length)]];
    if (type === REPORT_TYPES[2]) return [["Alertas ativos", String(alerts.length)], ["Críticos", String(alerts.filter((a) => a.priority === "Alta").length)], ["Produtores afetados", fmtNum(alerts.reduce((n, a) => n + a.affected, 0))], ["Arquivados", String(data.regionalAlerts.length - alerts.length)]];
    return [["Produtores acompanhados", String(trackedProducers.length)], ["Visitas nesta sessão", String(data.visits.length)], ["Visitas pendentes", String(trackedProducers.filter((t) => t.situation === "Visita pendente").length)], ["Risco alto", String(trackedProducers.filter((t) => t.risk === "Alto").length)]];
  }, [type, total, rows, sd, alerts, data.visits.length, data.regionalAlerts.length]);
  const summary =
    type === REPORT_TYPES[0]
      ? `${f.period}: ${fmtTons(total)} previstos em ${new Set(rows.map((r) => r.community)).size} comunidades.`
      : type === REPORT_TYPES[1]
        ? supplyDemandSummary(sd)
        : type === REPORT_TYPES[2]
          ? `${alerts.length} alertas ativos, ${alerts.filter((a) => a.priority === "Alta").length} de prioridade alta.`
          : `${trackedProducers.length} produtores acompanhados; ${trackedProducers.filter((t) => t.situation === "Visita pendente").length} com visita pendente.`;
  const prepare = () => {
    const stamp = `${DEMO_TODAY}T${new Date().toTimeString().slice(0, 5)}`;
    setPrepared(stamp);
    update((d) => ({ ...d, activity: [{ id: uid("ac"), time: stamp, text: `Relatório “${type}” preparado para demonstração.` }, ...d.activity] }));
    toast("Relatório preparado para demonstração.", "info");
  };
  return (
    <>
      <PageHead title="Relatórios e dados" description="Monte uma prévia dos indicadores do território." />
      <div className="route-search">
        <Field label="Tipo de relatório" as="select" value={type} onChange={setType} options={REPORT_TYPES} />
        <Field label="Período" as="select" value={f.period} onChange={s.setPeriod} options={PERIODS} />
        <Field label="Cultura" as="select" value={f.crop} onChange={s.setCrop} options={CROP_OPTIONS} />
        <Field label="Comunidade" as="select" value={f.community} onChange={s.setCommunity} options={COMM_OPTIONS} />
      </div>
      <Panel title={`Prévia: ${type}`}>
        <div className="stats-grid stats-grid-flat">
          {indicators.map(([k, v]) => (
            <div className="mini-stat" key={k}>
              <span>{k}</span>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
        <h3 className="modal-sub">Resumo executivo</h3>
        <p className="plain-summary">{summary}</p>
        {type === REPORT_TYPES[0] && rows.length > 0 && <HBarChart label="Volume previsto por comunidade" rows={sumBy(rows, (r) => r.community, (r) => r.volumeT).sort((a, b) => b.value - a.value)} />}
        {type === REPORT_TYPES[1] && <SupplyDemandChart data={sd} period={f.period.toLowerCase()} />}
        <p className="small-note">
          <Icon name="clock" size={16} /> Última atualização dos dados: {fmtDate(DEMO_TODAY)}, 08:40 (demonstrativo)
        </p>
      </Panel>
      <div className="form-actions flat">
        <span />
        <Button icon="file" onClick={prepare}>
          Preparar relatório
        </Button>
      </div>
      {prepared && (
        <Notice tone="success" icon="check" title="Relatório preparado para demonstração.">
          Preparado em {fmtWhen(prepared)}. Nenhum arquivo foi gerado nem baixado: este protótipo não cria PDF ou planilha.
        </Notice>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Comunidades                                                          */
/* ------------------------------------------------------------------ */

function communityStats(c: CommunityInfo) {
  const rows = territory.filter((t) => t.community === c.name);
  return { rows, volume: rows.reduce((n, r) => n + r.volumeT, 0), crops: Array.from(new Set(rows.map((r) => r.crop))) };
}

export function CommunitiesPage() {
  const { go, id } = useShell();
  const { data } = useApp();
  const [q, setQ] = useUiState("com.q", "");
  const detail = communities.find((c) => c.name === id);
  if (detail) {
    const st = communityStats(detail);
    const alerts = data.regionalAlerts.filter((a) => a.regions.includes(detail.name) && a.status !== "Arquivado");
    const tracked = trackedProducers.filter((t) => t.community === detail.name);
    return (
      <>
        <PageHead eyebrow={detail.region} title={detail.name} description={detail.description} back={() => go("comunidades")} action={<AutoBadge text={detail.risk} />} />
        <div className="stats-grid">
          <Stat icon="users" label="Produtores" value={String(detail.producers)} detail={detail.associations} />
          <Stat icon="box" label="Volume previsto" value={fmtTons(st.volume)} detail={`${plural(st.crops.length, "cultura", "culturas")}`} />
          <Stat icon="alert" label="Alertas ativos" value={String(alerts.length)} detail={alerts.length ? "Veja abaixo" : "Nenhum no momento"} tone="red" />
        </div>
        <Panel title="Produção por cultura">
          <DataTable caption={`Produção em ${detail.name}`} rows={st.rows} rowKey={(r) => r.crop} columns={[{ header: "Cultura", primary: true, cell: (r) => r.crop }, { header: "Produtores", cell: (r) => r.producers }, { header: "Volume", cell: (r) => fmtTons(r.volumeT) }, { header: "Colheita", cell: (r) => fmtDate(r.harvest) }, { header: "Situação", cell: (r) => r.status }]} />
        </Panel>
        <div className="dashboard-grid">
          <Panel title="Alertas da comunidade">
            {alerts.length ? (
              <ul className="row-list">
                {alerts.map((a) => (
                  <li key={a.id}>
                    <button type="button" className="row-item" onClick={() => go("regionais")}>
                      <span className="row-text">
                        <strong>{a.title}</strong>
                        <small>{a.guidance}</small>
                      </span>
                      <AutoBadge text={a.priority} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="panel-text">Nenhum alerta ativo.</p>
            )}
          </Panel>
          <Panel title="Produtores acompanhados">
            {tracked.length ? (
              <ul className="row-list">
                {tracked.map((t) => (
                  <li key={t.id}>
                    <button type="button" className="row-item" onClick={() => go("acompanhado", t.id)}>
                      <span className="row-text">
                        <strong>{t.name}</strong>
                        <small>{t.crops.join(", ")}</small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="panel-text">Nenhum produtor acompanhado nesta comunidade ainda.</p>
            )}
          </Panel>
        </div>
      </>
    );
  }
  const list = communities.filter((c) => matches(q, c.name, c.region, c.associations));
  return (
    <>
      <PageHead title="Comunidades" description="Indicadores de cada comunidade rural do território." />
      <FilterBar search={q} onSearch={setQ} onClear={() => setQ("")} placeholder="Buscar comunidade, região ou associação" />
      <ResultCount shown={list.length} total={communities.length} noun="comunidades" />
      {list.length ? (
        <div className="card-grid">
          {list.map((c) => {
            const st = communityStats(c);
            return (
              <article className="crop-card" key={c.name} aria-label={c.name}>
                <div className="card-body">
                  <div className="card-head">
                    <span className="crop-symbol">
                      <Icon name="home" />
                    </span>
                    <div>
                      <h3>{c.name}</h3>
                      <p>{c.region}</p>
                    </div>
                    <AutoBadge text={c.risk} />
                  </div>
                  <p className="panel-text">{c.description}</p>
                  <MetaGrid items={[["Produtores", String(c.producers)], ["Volume previsto", fmtTons(st.volume)], ["Culturas", st.crops.join(", ")], ["Associação", c.associations]]} />
                </div>
                <div className="card-actions">
                  <Button onClick={() => go("comunidades", c.name)} ariaLabel={`Ver detalhes: ${c.name}`}>
                    Ver detalhes
                  </Button>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <NoResults onClear={() => setQ("")} />
      )}
    </>
  );
}
