import { useMemo, useState } from "react";
import { DEMO_TODAY, compatibleProducers, cultureOptions, futureHarvests } from "../data/seed";
import { daysUntil, fmtDate, fmtDay, fmtMonthYear, fmtNum, fmtQty, fmtTons, fmtWhen, matches, norm, plural, toISO, toTons, uid } from "../lib/format";
import { useApp, useUiState } from "../state/store";
import { useShell } from "../state/shell";
import type { CompatibleProducer, Demand, DemandStatus, FutureHarvest, Negotiation, NegotiationStatus, Unit } from "../types";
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
  RecommendedItem,
  RecommendedList,
  ResultCount,
  Stat,
  Stepper,
  Success,
  Tabs,
  ViewToggle,
} from "../ui";

/* ------------------------------------------------------------------ */
/* Funções auxiliares                                                   */
/* ------------------------------------------------------------------ */

export function producersForDemand(d: Pick<Demand, "product">): CompatibleProducer[] {
  const p = norm(d.product);
  return compatibleProducers.filter((pr) => pr.crops.some((c) => p.includes(norm(c)) || norm(c).includes(norm(p.split(" ")[0]))));
}
const producerById = (id: string) => compatibleProducers.find((p) => p.id === id);
const demandLabel = (d: Demand) => `${d.product} — ${fmtQty(d.quantity, d.unit)} (${d.status})`;

/** Modal para vincular um produtor (ou uma safra futura) a uma demanda. */
function LinkModal({ producerId, harvestId, close }: { producerId: string; harvestId?: string; close: () => void }) {
  const { data, update, toast } = useApp();
  const { id } = useShell();
  const open = data.demands.filter((d) => d.status === "Ativa" || d.status === "Em negociação" || d.status === "Rascunho");
  const [demandId, setDemandId] = useState(open.find((d) => d.id === id)?.id ?? open[0]?.id ?? "");
  const producer = producerById(producerId);
  const submit = () => {
    const exists = data.links.some((l) => l.demandId === demandId && l.producerId === producerId && l.harvestId === harvestId);
    if (exists) {
      toast("Este produtor já está vinculado a esta demanda.", "warning");
      return close();
    }
    update((d) => ({ ...d, links: [{ id: uid("l"), demandId, producerId, harvestId, createdAt: DEMO_TODAY }, ...d.links] }));
    toast(`${producer?.name ?? "Produtor"} vinculado à demanda.`);
    close();
  };
  return (
    <Modal title="Vincular à demanda" close={close} size="sm" initialFocusSelector="select">
      {open.length ? (
        <>
          <p className="modal-lead">
            Escolha a demanda que {producer?.name} poderá atender.
          </p>
          <Field label="Demanda" as="select" value={demandId} onChange={setDemandId} options={open.map((d) => ({ value: d.id, label: demandLabel(d) }))} />
          <div className="dialog-actions">
            <Button kind="secondary" onClick={close}>
              Cancelar
            </Button>
            <Button onClick={submit}>Vincular</Button>
          </div>
        </>
      ) : (
        <Empty icon="file" title="Nenhuma demanda aberta" text="Publique uma demanda para poder vincular produtores." />
      )}
    </Modal>
  );
}

/** Cria (ou reaproveita) uma negociação "Aguardando resposta". */
function useRequestContact() {
  const { data, update, toast } = useApp();
  return (producerId: string, demand?: Demand) => {
    const exists = data.negotiations.find((n) => n.producerId === producerId && n.demandId === demand?.id);
    if (exists) {
      toast("Você já solicitou contato. Acompanhe em Negociações.", "info");
      return exists;
    }
    const n: Negotiation = {
      id: uid("n"),
      producerId,
      demandId: demand?.id,
      product: demand?.product ?? "A definir",
      volume: demand ? fmtQty(demand.quantity, demand.unit) : "A definir",
      status: "Aguardando resposta",
      updatedAt: DEMO_TODAY,
      note: "Solicitação enviada.",
    };
    update((d) => ({ ...d, negotiations: [n, ...d.negotiations] }));
    toast("Contato solicitado. O produtor decide se autoriza o compartilhamento (demonstração).", "info");
    return n;
  };
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                            */
/* ------------------------------------------------------------------ */

export function BuyerDashboard() {
  const { go } = useShell();
  const { data, update, profile } = useApp();
  const active = data.demands.filter((d) => d.status === "Ativa" || d.status === "Em negociação");
  const inNeg = data.negotiations.filter((n) => n.status === "Em conversa" || n.status === "Contato autorizado" || n.status === "Aguardando resposta");
  const volume = data.demands.filter((d) => d.status === "Em negociação").reduce((s, d) => s + toTons(d.quantity, d.unit), 0);
  const unread = data.responses.filter((r) => !r.read);
  const recent = [...data.demands].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 3);
  const deliveries = [...active].sort((a, b) => a.deadline.localeCompare(b.deadline)).slice(0, 3);
  const top = [...compatibleProducers].sort((a, b) => b.match - a.match).slice(0, 3);
  const first = profile.name;
  return (
    <>
      <PageHead
        eyebrow="Visão geral"
        title={`Bom dia, ${first}`}
        description="Acompanhe suas demandas e encontre produção local em Caruaru."
        action={
          <Button icon="plus" onClick={() => go("demanda-nova")}>
            Publicar demanda
          </Button>
        }
      />
      <div className="stats-grid">
        <Stat icon="file" label="Demandas ativas" value={String(active.length)} detail={`${data.demands.filter((d) => d.status === "Rascunho").length} rascunho(s)`} onClick={() => go("demandas")} />
        <Stat icon="users" label="Produtores compatíveis" value={String(compatibleProducers.length)} detail={`${compatibleProducers.filter((p) => p.match >= 90).length} com alto encaixe`} onClick={() => go("produtores")} />
        <Stat icon="box" label="Volume em negociação" value={fmtTons(volume)} detail={plural(inNeg.length, "negociação", "negociações")} onClick={() => go("negociacoes")} />
        <Stat icon="bell" label="Novas respostas" value={String(unread.length)} detail={unread.length ? "Requer atenção" : "Tudo lido"} tone="yellow" onClick={() => go("demandas")} />
      </div>
      <div className="dashboard-grid">
        <Panel title="Demandas recentes" action={<PanelLink onClick={() => go("demandas")}>Ver todas</PanelLink>}>
          <ul className="row-list">
            {recent.map((d) => (
              <li key={d.id}>
                <button type="button" className="row-item" onClick={() => go("demanda", d.id)}>
                  <span className="row-text">
                    <strong>{d.product}</strong>
                    <small>
                      {fmtQty(d.quantity, d.unit)} • prazo {fmtDate(d.deadline)}
                    </small>
                  </span>
                  <span className="row-meta">{d.interested} interessados</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Produtores recomendados" action={<PanelLink onClick={() => go("produtores")}>Ver todos</PanelLink>}>
          <RecommendedList>
            {top.map((p) => (
              <RecommendedItem key={p.id} percent={p.match} name={p.name} details={`${p.community} • ${p.crops.join(", ")}`} onAction={() => go("produtor", p.id)} />
            ))}
          </RecommendedList>
        </Panel>
        <Panel title="Próximas entregas" action={<PanelLink onClick={() => go("negociacoes")}>Ver negociações</PanelLink>}>
          {deliveries.length ? (
            <ul className="row-list">
              {deliveries.map((d) => (
                <li key={d.id}>
                  <button type="button" className="row-item" onClick={() => go("demanda", d.id)}>
                    <span className="row-icon" aria-hidden="true">
                      <Icon name="truck" size={18} />
                    </span>
                    <span className="row-text">
                      <strong>
                        {d.product} — {fmtQty(d.quantity, d.unit)}
                      </strong>
                      <small>
                        {d.delivery} • {d.transport}
                      </small>
                    </span>
                    <span className="row-meta">{fmtDay(d.deadline)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-text">Nenhuma entrega prevista.</p>
          )}
        </Panel>
        <Panel title="Respostas recentes" action={<PanelLink onClick={() => go("demandas")}>Ver demandas</PanelLink>}>
          <ul className="row-list">
            {data.responses.slice(0, 4).map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  className="row-item"
                  onClick={() => {
                    update((d) => ({ ...d, responses: d.responses.map((x) => (x.id === r.id ? { ...x, read: true } : x)) }));
                    go("demanda", r.demandId);
                  }}
                >
                  <span className="row-text">
                    <strong>{producerById(r.producerId)?.name}</strong>
                    <small>{r.text}</small>
                    <small>{fmtWhen(r.time)}</small>
                  </span>
                  <span className="row-meta">{r.read ? "Lida" : <AutoBadge text="Novo" />}</span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
      <h2 className="section-title">Ações rápidas</h2>
      <div className="quick-actions">
        {(
          [
            ["plus", "Publicar demanda", "Informe o que precisa comprar", () => go("demanda-nova")],
            ["users", "Encontrar produtores", "Veja quem produz o que você procura", () => go("produtores")],
            ["calendar", "Safras futuras", "Planeje compras com antecedência", () => go("futuras")],
            ["truck", "Planejar transporte", "Encontre rotas compartilhadas", () => go("logistica")],
          ] as const
        ).map(([icon, t, s, run]) => (
          <button type="button" key={t} onClick={run}>
            <Icon name={icon} />
            <span>
              <strong>{t}</strong>
              <small>{s}</small>
            </span>
          </button>
        ))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Minhas demandas                                                      */
/* ------------------------------------------------------------------ */

const demandTabs: { id: string; label: string; match?: DemandStatus[] }[] = [
  { id: "todas", label: "Todas" },
  { id: "ativas", label: "Ativas", match: ["Ativa"] },
  { id: "negociacao", label: "Em negociação", match: ["Em negociação"] },
  { id: "rascunhos", label: "Rascunhos", match: ["Rascunho"] },
  { id: "concluidas", label: "Concluídas", match: ["Concluída"] },
  { id: "encerradas", label: "Encerradas", match: ["Encerrada"] },
];
const demandSort = ["Mais recentes", "Prazo mais próximo", "Maior quantidade", "Produto (A–Z)"];
const kinds = ["Todos os tipos", "Comercial", "PNAE", "PAA"];

type DemandAction = { kind: "close" | "delete"; demand: Demand };

export function DemandsPage() {
  const { go } = useShell();
  const { data, update, toast } = useApp();
  const [q, setQ] = useUiState("dem.q", "");
  const [tab, setTab] = useUiState("dem.tab", "todas");
  const [kind, setKind] = useUiState("dem.kind", kinds[0]);
  const [sort, setSort] = useUiState("dem.sort", demandSort[0]);
  const [view, setView] = useUiState("dem.view", "cards");
  const [action, setAction] = useState<DemandAction | null>(null);

  const list = useMemo(() => {
    const t = demandTabs.find((x) => x.id === tab);
    return data.demands
      .filter((d) => (!t?.match || t.match.includes(d.status)) && matches(q, d.product, d.delivery, d.kind, d.requirements) && (kind === kinds[0] || d.kind === kind))
      .sort((a, b) => (sort === demandSort[0] ? b.createdAt.localeCompare(a.createdAt) : sort === demandSort[1] ? a.deadline.localeCompare(b.deadline) : sort === demandSort[2] ? toTons(b.quantity, b.unit) - toTons(a.quantity, a.unit) : a.product.localeCompare(b.product)));
  }, [data.demands, q, tab, kind, sort]);
  const clear = () => {
    setQ("");
    setKind(kinds[0]);
    setTab("todas");
  };
  const duplicate = (d: Demand) => {
    const copy: Demand = { ...d, id: uid("d"), status: "Rascunho", interested: 0, createdAt: DEMO_TODAY, requirements: d.requirements };
    update((s) => ({ ...s, demands: [copy, ...s.demands] }));
    toast("Demanda duplicada como rascunho.");
    setTab("rascunhos");
  };
  const rowActions = (d: Demand) => {
    const closed = d.status === "Encerrada" || d.status === "Concluída";
    return (
      <>
        <Button onClick={() => go("demanda", d.id)} ariaLabel={`Ver detalhes: ${d.product}`}>
          Ver detalhes
        </Button>
        <Button kind="ghost" icon="edit" onClick={() => go("demanda-nova", d.id)} ariaLabel={`Editar: ${d.product}`}>
          Editar
        </Button>
        <Button kind="ghost" icon="copy" onClick={() => duplicate(d)} ariaLabel={`Duplicar: ${d.product}`}>
          Duplicar
        </Button>
        {!closed && (
          <Button kind="ghost" icon="close" onClick={() => setAction({ kind: "close", demand: d })} ariaLabel={`Encerrar: ${d.product}`}>
            Encerrar
          </Button>
        )}
        <Button kind="danger-outline" icon="trash" onClick={() => setAction({ kind: "delete", demand: d })} ariaLabel={`Excluir: ${d.product}`}>
          Excluir
        </Button>
      </>
    );
  };
  return (
    <>
      <PageHead
        title="Minhas demandas"
        description="Gerencie o que você precisa comprar e acompanhe os produtores interessados."
        action={
          <>
            <ViewToggle value={view} onChange={setView} options={[{ id: "cards", label: "Cards", icon: "grid" }, { id: "tabela", label: "Tabela", icon: "table" }]} />
            <Button icon="plus" onClick={() => go("demanda-nova")}>
              Nova demanda
            </Button>
          </>
        }
      />
      <Tabs label="Situação das demandas" value={tab} onChange={setTab} items={demandTabs.map((t) => ({ id: t.id, label: t.label, count: t.match ? data.demands.filter((d) => t.match!.includes(d.status)).length : data.demands.length }))} />
      <FilterBar search={q} onSearch={setQ} onClear={clear} placeholder="Buscar por produto ou local de entrega" filters={[{ label: "Tipo", value: kind, onChange: setKind, options: kinds }, { label: "Ordenar por", value: sort, onChange: setSort, options: demandSort }]} />
      <ResultCount shown={list.length} total={data.demands.length} noun="demandas" />
      {!data.demands.length ? (
        <Empty icon="file" title="Você ainda não publicou demandas" text="Publique a primeira para receber respostas de produtores." action={<Button onClick={() => go("demanda-nova")}>Publicar demanda</Button>} />
      ) : !list.length ? (
        <NoResults onClear={clear} />
      ) : view === "cards" ? (
        <div className="card-grid">
          {list.map((d) => (
            <article className="demand-card crop-card" key={d.id} aria-label={`Demanda de ${d.product}`}>
              <div className="card-body">
                <div className="card-head">
                  <span className="crop-symbol">
                    <Icon name="file" />
                  </span>
                  <div>
                    <h3>{d.product}</h3>
                    <p>{d.kind}</p>
                  </div>
                  <AutoBadge text={d.status} />
                </div>
                <MetaGrid items={[["Quantidade", fmtQty(d.quantity, d.unit)], ["Prazo", fmtDate(d.deadline)], ["Entrega", d.delivery], ["Interessados", String(d.interested)]]} />
              </div>
              <div className="card-actions" role="group" aria-label={`Ações da demanda de ${d.product}`}>
                {rowActions(d)}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <DataTable
          caption="Minhas demandas"
          rows={list}
          rowKey={(d) => d.id}
          columns={[
            { header: "Produto", primary: true, cell: (d) => d.product },
            { header: "Quantidade", cell: (d) => fmtQty(d.quantity, d.unit) },
            { header: "Prazo", cell: (d) => fmtDate(d.deadline) },
            { header: "Tipo", cell: (d) => d.kind },
            { header: "Interessados", cell: (d) => d.interested },
            { header: "Status", cell: (d) => <AutoBadge text={d.status} /> },
            { header: "Ações", cell: (d) => <div className="table-actions table-actions-wrap">{tableActions(d, go, duplicate, setAction)}</div> },
          ]}
        />
      )}
      {action && (
        <ConfirmDialog
          danger
          title={action.kind === "delete" ? "Excluir demanda?" : "Encerrar demanda?"}
          text={action.kind === "delete" ? `A demanda de ${action.demand.product} será removida da lista.` : `A demanda de ${action.demand.product} deixará de receber novas respostas. Você poderá duplicá-la depois.`}
          confirmLabel={action.kind === "delete" ? "Excluir demanda" : "Encerrar demanda"}
          onCancel={() => setAction(null)}
          onConfirm={() => {
            if (action.kind === "delete") {
              update((d) => ({ ...d, demands: d.demands.filter((x) => x.id !== action.demand.id) }));
              toast("Demanda excluída.", "info");
            } else {
              update((d) => ({ ...d, demands: d.demands.map((x) => (x.id === action.demand.id ? { ...x, status: "Encerrada" } : x)) }));
              toast("Demanda encerrada.", "info");
            }
            setAction(null);
          }}
        />
      )}
    </>
  );
}

function tableActions(d: Demand, go: ReturnType<typeof useShell>["go"], duplicate: (d: Demand) => void, setAction: (a: DemandAction) => void) {
  const closed = d.status === "Encerrada" || d.status === "Concluída";
  return (
    <>
      <button type="button" onClick={() => go("demanda", d.id)} aria-label={`Ver detalhes: ${d.product}`}>
        Ver detalhes
      </button>
      <button type="button" onClick={() => go("demanda-nova", d.id)} aria-label={`Editar: ${d.product}`}>
        Editar
      </button>
      <button type="button" onClick={() => duplicate(d)} aria-label={`Duplicar: ${d.product}`}>
        Duplicar
      </button>
      {!closed && (
        <button type="button" onClick={() => setAction({ kind: "close", demand: d })} aria-label={`Encerrar: ${d.product}`}>
          Encerrar
        </button>
      )}
      <button type="button" className="danger" onClick={() => setAction({ kind: "delete", demand: d })} aria-label={`Excluir: ${d.product}`}>
        Excluir
      </button>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Publicar / editar demanda                                            */
/* ------------------------------------------------------------------ */

interface DemandForm {
  product: string;
  quantity: string;
  unit: string;
  deadline: string;
  delivery: string;
  transport: string;
  kind: string;
  requirements: string;
}
const blankDemand: DemandForm = { product: "Tomate", quantity: "", unit: "kg", deadline: "", delivery: "", transport: "Comprador retira", kind: "Comercial", requirements: "" };

export function DemandFormPage() {
  const { go, id } = useShell();
  const { data, update, toast } = useApp();
  const editing = data.demands.find((d) => d.id === id);
  const draft = data.drafts.demanda as DemandForm | undefined;
  const [form, setForm] = useState<DemandForm>(() =>
    editing
      ? { product: editing.product, quantity: String(editing.quantity), unit: editing.unit, deadline: editing.deadline, delivery: editing.delivery, transport: editing.transport, kind: editing.kind, requirements: editing.requirements }
      : (draft ?? blankDemand),
  );
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<{ demand: Demand; draft: boolean } | null>(null);
  const set = (k: keyof DemandForm) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const steps = [
    { title: "Produto e quantidade", description: "O que você precisa" },
    { title: "Entrega", description: "Prazo e local" },
    { title: "Tipo e revisão", description: "Conferir e publicar" },
  ];
  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 1) {
      if (!form.product.trim()) e.product = "Informe o produto que você procura.";
      if (!(Number(form.quantity.replace(",", ".")) > 0)) e.quantity = "Informe a quantidade com um número maior que zero. Exemplo: 1200.";
    }
    if (s === 2) {
      if (!form.deadline) e.deadline = "Informe o prazo de entrega.";
      else if (form.deadline <= DEMO_TODAY) e.deadline = "O prazo precisa ser uma data futura.";
      if (!form.delivery.trim()) e.delivery = "Informe o local de entrega. Exemplo: Centro, Caruaru.";
    }
    setErrors(e);
    return !Object.values(e).some(Boolean);
  };
  const build = (status: DemandStatus): Demand => ({
    id: editing?.id ?? uid("d"),
    product: form.product.trim(),
    quantity: Number(form.quantity.replace(",", ".")) || 0,
    unit: form.unit as Unit,
    deadline: form.deadline,
    delivery: form.delivery.trim(),
    transport: form.transport,
    kind: form.kind as Demand["kind"],
    requirements: form.requirements.trim() || "Sem requisitos adicionais.",
    status,
    interested: editing?.interested ?? 0,
    createdAt: editing?.createdAt ?? DEMO_TODAY,
  });
  const commit = (status: DemandStatus) => {
    const d = build(status);
    update((s) => {
      const drafts = { ...s.drafts };
      delete drafts.demanda;
      return { ...s, drafts, demands: editing ? s.demands.map((x) => (x.id === d.id ? d : x)) : [d, ...s.demands] };
    });
    setDone({ demand: d, draft: status === "Rascunho" });
    toast(status === "Rascunho" ? "Rascunho salvo." : editing ? "Demanda atualizada." : "Demanda publicada.");
  };
  const saveDraft = () => {
    if (!form.product.trim()) {
      setStep(1);
      setErrors({ product: "Informe ao menos o produto para salvar o rascunho." });
      return;
    }
    commit("Rascunho");
  };
  if (done)
    return (
      <Success
        title={done.draft ? "Rascunho salvo!" : editing ? "Demanda atualizada!" : "Demanda publicada!"}
        text={done.draft ? "Você pode continuar a edição quando quiser em Minhas demandas." : "Produtores compatíveis já podem responder. Você verá as respostas em Minhas demandas."}
        action={
          <>
            <Button onClick={() => go("demandas")}>Ver minhas demandas</Button>
            <Button kind="secondary" onClick={() => go("demanda", done.demand.id)}>
              Ver detalhe
            </Button>
          </>
        }
      />
    );
  return (
    <>
      <PageHead title={editing ? "Editar demanda" : "Publicar demanda"} description="Conte o que você precisa comprar. Produtores compatíveis serão avisados." back={() => go("demandas")} />
      <Stepper steps={steps} current={step} label="Etapas da demanda" />
      <div className="form-layout">
        <section className="form-card">
          <h2>{steps[step - 1].title}</h2>
          <p className="form-lead">{["Informe o produto e a quantidade desejada.", "Diga quando e onde a entrega deve acontecer.", "Escolha o tipo de compra e revise antes de publicar."][step - 1]}</p>
          <ErrorSummary errors={Object.values(errors).filter(Boolean)} />
          <div className="form-grid">
            {step === 1 && (
              <>
                <Field label="Produto" required as="select" value={cultureOptions.includes(form.product) ? form.product : "Outro"} onChange={(v) => set("product")(v === "Outro" ? "" : v)} options={[...cultureOptions, "Outro"]} />
                {!cultureOptions.includes(form.product) && <Field label="Nome do produto" required value={form.product} onChange={set("product")} error={errors.product} placeholder="Ex.: Milho verde" />}
                <Field label="Quantidade" required value={form.quantity} onChange={set("quantity")} inputMode="decimal" error={errors.quantity} placeholder="Ex.: 1200" />
                <Field label="Unidade" as="select" value={form.unit} onChange={set("unit")} options={[{ value: "kg", label: "Quilogramas (kg)" }, { value: "t", label: "Toneladas (t)" }, { value: "maços", label: "Maços" }, { value: "unidades", label: "Unidades" }]} />
                <div className="full">
                  <Field label="Requisitos de qualidade" as="textarea" rows={3} value={form.requirements} onChange={set("requirements")} help="Exemplo: embalagem, tamanho, maturação." />
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <Field label="Prazo de entrega" required type="date" value={form.deadline} onChange={set("deadline")} error={errors.deadline} />
                <Field label="Local de entrega" required value={form.delivery} onChange={set("delivery")} error={errors.delivery} placeholder="Ex.: Centro, Caruaru" />
                <Field label="Transporte" as="select" value={form.transport} onChange={set("transport")} options={["Comprador retira", "Entrega pelo produtor", "Rota compartilhada", "A combinar"]} />
              </>
            )}
            {step === 3 && (
              <>
                <Field label="Tipo de compra" as="select" value={form.kind} onChange={set("kind")} options={["Comercial", "PNAE", "PAA"]} help="PNAE e PAA são programas públicos de alimentação." />
                <div className="full">
                  <dl className="review-list">
                    {(
                      [
                        ["Produto", form.product || "—"],
                        ["Quantidade", `${form.quantity || "—"} ${form.unit}`],
                        ["Prazo", form.deadline ? fmtDate(form.deadline) : "—"],
                        ["Entrega", form.delivery || "—"],
                        ["Transporte", form.transport],
                        ["Tipo", form.kind],
                        ["Requisitos", form.requirements || "Sem requisitos adicionais"],
                      ] as const
                    ).map(([k, v]) => (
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
            <div>
              <Button kind="ghost" icon="file" onClick={saveDraft}>
                Salvar rascunho
              </Button>
            </div>
            <div>
              {step > 1 && (
                <Button kind="secondary" onClick={() => setStep(step - 1)}>
                  Voltar
                </Button>
              )}
              {step < 3 ? (
                <Button onClick={() => validate(step) && setStep(step + 1)}>Continuar</Button>
              ) : (
                <Button onClick={() => validate(1) && validate(2) ? commit(editing && editing.status !== "Rascunho" ? editing.status : "Ativa") : setStep(!validate(1) ? 1 : 2)}>{editing && editing.status !== "Rascunho" ? "Salvar alterações" : "Publicar demanda"}</Button>
              )}
            </div>
          </div>
        </section>
        <aside className="tip-card">
          <span>
            <Icon name="file" />
          </span>
          <h3>Dica simples</h3>
          <p>{step === 1 ? "Quanto mais claro o produto e a quantidade, mais fácil é para o produtor responder." : step === 2 ? "Prazos mais longos aumentam o número de produtores compatíveis." : "Confira tudo antes de publicar. Você poderá editar depois."}</p>
          <p className="small-note">A AgroConecta apenas conecta as partes. Não há pagamento nem comissão na plataforma.</p>
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Detalhe da demanda                                                   */
/* ------------------------------------------------------------------ */

export function DemandDetailPage() {
  const { go, id } = useShell();
  const { data, update, toast } = useApp();
  const requestContact = useRequestContact();
  const [link, setLink] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const demand = data.demands.find((d) => d.id === id);
  if (!demand)
    return (
      <>
        <PageHead title="Demanda não encontrada" back={() => go("demandas")} />
        <Empty icon="file" title="Esta demanda não existe mais" text="Ela pode ter sido excluída." action={<Button onClick={() => go("demandas")}>Ver minhas demandas</Button>} />
      </>
    );
  const declined = (data.drafts.declined as string[] | undefined) ?? [];
  const interested = producersForDemand(demand).filter((p) => !declined.includes(`${demand.id}:${p.id}`));
  const linked = data.links.filter((l) => l.demandId === demand.id).map((l) => l.producerId);
  const togglePick = (pid: string) => setPicked((p) => (p.includes(pid) ? p.filter((x) => x !== pid) : p.length >= 3 ? p : [...p, pid]));
  const comparing = interested.filter((p) => picked.includes(p.id));
  return (
    <>
      <PageHead eyebrow={`Demanda ${demand.kind}`} title={`${demand.product} — ${fmtQty(demand.quantity, demand.unit)}`} description={`Publicada em ${fmtDate(demand.createdAt)}`} back={() => go("demandas")} action={<AutoBadge text={demand.status} />} />
      <div className="detail-layout">
        <section className="detail-card">
          <MetaGrid cols={3} items={[["Produto", demand.product], ["Quantidade", fmtQty(demand.quantity, demand.unit)], ["Prazo", `${fmtDate(demand.deadline)} (${daysUntil(demand.deadline) >= 0 ? `em ${daysUntil(demand.deadline)} dias` : "vencido"})`], ["Entrega", demand.delivery], ["Transporte", demand.transport], ["Tipo", demand.kind], ["Status", demand.status], ["Interessados", String(interested.length || demand.interested)]]} />
          <h3>Requisitos</h3>
          <p>{demand.requirements}</p>
          <h3>Produtores interessados</h3>
          {interested.length ? (
            <ul className="row-list">
              {interested.map((p) => (
                <li key={p.id} className="interested-row">
                  <div className="row-item">
                    <span className="row-text">
                      <strong>{p.name}</strong>
                      <small>
                        {p.community} • {p.match}% compatível • {fmtNum(p.volumeT, 1)} t disponíveis
                      </small>
                      {linked.includes(p.id) && <AutoBadge text="Vinculado" />}
                    </span>
                  </div>
                  <div className="card-actions compact">
                    <Button kind="secondary" onClick={() => go("produtor", p.id)} ariaLabel={`Ver perfil: ${p.name}`}>
                      Ver perfil
                    </Button>
                    <Button kind="secondary" onClick={() => requestContact(p.id, demand)} ariaLabel={`Solicitar contato: ${p.name}`}>
                      Solicitar contato
                    </Button>
                    <Button onClick={() => setLink(p.id)} ariaLabel={`Vincular à demanda: ${p.name}`} disabled={linked.includes(p.id)}>
                      {linked.includes(p.id) ? "Vinculado" : "Vincular à demanda"}
                    </Button>
                    <Button
                      kind="danger-outline"
                      onClick={() => {
                        update((d) => ({ ...d, drafts: { ...d.drafts, declined: [...declined, `${demand.id}:${p.id}`] } }));
                        toast(`${p.name} recusado para esta demanda.`, "info");
                      }}
                      ariaLabel={`Recusar: ${p.name}`}
                    >
                      Recusar
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-text">Ainda não há produtores interessados nesta demanda.</p>
          )}
        </section>
        <aside className="detail-side">
          <h3>Ações</h3>
          <Button icon="compare" disabled={interested.length < 2} onClick={() => setCompare(true)}>
            Comparar produtores
          </Button>
          <Button kind="secondary" icon="edit" onClick={() => go("demanda-nova", demand.id)}>
            Editar demanda
          </Button>
          <Button kind="secondary" icon="users" onClick={() => go("produtores")}>
            Buscar mais produtores
          </Button>
          <p className="small-note">Contatos só aparecem depois que o produtor autoriza.</p>
        </aside>
      </div>
      {link && <LinkModal producerId={link} close={() => setLink(null)} />}
      {compare && (
        <Modal title="Comparar produtores" close={() => setCompare(false)} size="lg">
          <p className="modal-lead">Marque de 2 a 3 produtores para comparar.</p>
          <div className="check-grid">
            {interested.map((p) => (
              <label className="check-row" key={p.id}>
                <input type="checkbox" checked={picked.includes(p.id)} onChange={() => togglePick(p.id)} />
                <span>{p.name}</span>
              </label>
            ))}
          </div>
          {comparing.length >= 2 ? (
            <DataTable
              caption="Comparação de produtores"
              rows={comparing}
              rowKey={(p) => p.id}
              columns={[
                { header: "Produtor", primary: true, cell: (p) => p.name },
                { header: "Compatibilidade", cell: (p) => `${p.match}%` },
                { header: "Volume", cell: (p) => `${fmtNum(p.volumeT, 1)} t` },
                { header: "Distância", cell: (p) => `${p.distanceKm} km` },
                { header: "Transporte", cell: (p) => p.transport },
                { header: "Práticas", cell: (p) => p.practices },
              ]}
            />
          ) : (
            <p className="panel-text">Selecione pelo menos dois produtores.</p>
          )}
          <div className="dialog-actions">
            <Button onClick={() => setCompare(false)}>Fechar</Button>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Produtores compatíveis                                               */
/* ------------------------------------------------------------------ */

const cropFilter = ["Todas as culturas", "Tomate", "Coentro", "Alface", "Feijão", "Milho", "Macaxeira", "Inhame", "Pimentão"];
const commFilter = ["Todas as comunidades", ...Array.from(new Set(compatibleProducers.map((p) => p.community))).sort()];
const distFilter = ["Qualquer distância", "Até 10 km", "Até 15 km", "Até 25 km"];
const prodSort = ["Maior compatibilidade", "Menor distância", "Maior volume"];

export function ProducersPage() {
  const { go } = useShell();
  const [q, setQ] = useUiState("prod.q", "");
  const [crop, setCrop] = useUiState("prod.crop", cropFilter[0]);
  const [comm, setComm] = useUiState("prod.comm", commFilter[0]);
  const [dist, setDist] = useUiState("prod.dist", distFilter[0]);
  const [sort, setSort] = useUiState("prod.sort", prodSort[0]);
  const [link, setLink] = useState<string | null>(null);
  const maxKm = dist === distFilter[0] ? Infinity : Number(dist.replace(/\D/g, ""));
  const list = compatibleProducers
    .filter((p) => matches(q, p.name, p.community, p.crops.join(" "), p.practices) && (crop === cropFilter[0] || p.crops.some((c) => norm(c) === norm(crop))) && (comm === commFilter[0] || p.community === comm) && p.distanceKm <= maxKm)
    .sort((a, b) => (sort === prodSort[0] ? b.match - a.match : sort === prodSort[1] ? a.distanceKm - b.distanceKm : b.volumeT - a.volumeT));
  const clear = () => {
    setQ("");
    setCrop(cropFilter[0]);
    setComm(commFilter[0]);
    setDist(distFilter[0]);
  };
  return (
    <>
      <PageHead title="Produtores compatíveis" description="Produtores da região que cultivam o que você procura, ordenados pelo encaixe com suas demandas." />
      <FilterBar search={q} onSearch={setQ} onClear={clear} placeholder="Buscar produtor, comunidade ou cultura" filters={[{ label: "Cultura", value: crop, onChange: setCrop, options: cropFilter }, { label: "Comunidade", value: comm, onChange: setComm, options: commFilter }, { label: "Distância", value: dist, onChange: setDist, options: distFilter }, { label: "Ordenar por", value: sort, onChange: setSort, options: prodSort }]} />
      <ResultCount shown={list.length} total={compatibleProducers.length} noun="produtores" />
      {list.length ? (
        <div className="list-cards">
          {list.map((p) => (
            <article className="opportunity-card producer-card" key={p.id} aria-label={p.name}>
              <div className="rec-score">
                <span className="match-ring" aria-label={`${p.match}% compatível`}>
                  <strong>{p.match}%</strong>
                  <small>compatível</small>
                </span>
              </div>
              <div className="op-main">
                <h3>{p.name}</h3>
                <p>
                  {p.community} • {p.distanceKm} km • {p.associates > 1 ? `${p.associates} associados` : "produtor individual"}
                </p>
                <div className="tag-row">
                  {p.crops.map((c) => (
                    <Chip key={c}>{c}</Chip>
                  ))}
                  <Chip icon="box">{fmtNum(p.volumeT, 1)} t</Chip>
                </div>
                <span className="verified">
                  <Icon name="shield" size={16} /> Perfil verificado
                </span>
              </div>
              <div className="op-action">
                <Button onClick={() => go("produtor", p.id)} ariaLabel={`Ver perfil: ${p.name}`}>
                  Ver perfil
                </Button>
                <Button kind="secondary" onClick={() => setLink(p.id)} ariaLabel={`Vincular à demanda: ${p.name}`}>
                  Vincular à demanda
                </Button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <NoResults onClear={clear} />
      )}
      {link && <LinkModal producerId={link} close={() => setLink(null)} />}
    </>
  );
}

export function ProducerProfilePage() {
  const { go, id } = useShell();
  const { data } = useApp();
  const requestContact = useRequestContact();
  const [link, setLink] = useState<string | null>(null);
  const p = producerById(id ?? "");
  if (!p)
    return (
      <>
        <PageHead title="Produtor não encontrado" back={() => go("produtores")} />
        <Empty icon="users" title="Não encontramos este perfil" text="Volte para a lista e escolha outro produtor." action={<Button onClick={() => go("produtores")}>Ver produtores</Button>} />
      </>
    );
  const neg = data.negotiations.find((n) => n.producerId === p.id);
  return (
    <>
      <PageHead eyebrow="Perfil do produtor" title={p.name} description={`${p.community}, Caruaru — ${p.distanceKm} km de você`} back={() => go("produtores")} action={<span className="match-ring" aria-label={`${p.match}% compatível`}><strong>{p.match}%</strong><small>compatível</small></span>} />
      <div className="detail-layout">
        <section className="detail-card">
          <MetaGrid cols={3} items={[["Volume disponível", `${fmtNum(p.volumeT, 1)} t`], ["Associados", p.associates > 1 ? String(p.associates) : "Produtor individual"], ["Distância", `${p.distanceKm} km`], ["Transporte", p.transport], ["Práticas", p.practices], ["Culturas", p.crops.join(", ")]]} />
          <h3>Safras previstas</h3>
          <DataTable caption={`Safras de ${p.name}`} rows={p.harvests} rowKey={(h) => h.culture} columns={[{ header: "Cultura", primary: true, cell: (h) => h.culture }, { header: "Quantidade", cell: (h) => h.quantity }, { header: "Janela de colheita", cell: (h) => h.window }]} />
          <h3>Privacidade</h3>
          <div className="privacy-note">
            <Icon name="shield" />
            <p>Telefone e endereço não são exibidos. O contato só é liberado depois que o produtor autorizar.</p>
          </div>
        </section>
        <aside className="detail-side">
          <h3>Ações</h3>
          {neg && <AutoBadge text={neg.status} />}
          <Button icon="message" onClick={() => requestContact(p.id)}>
            Solicitar contato
          </Button>
          <Button kind="secondary" icon="link" onClick={() => setLink(p.id)}>
            Vincular à demanda
          </Button>
          <Button kind="secondary" icon="calendar" onClick={() => go("futuras")}>
            Ver safras futuras
          </Button>
        </aside>
      </div>
      {link && <LinkModal producerId={link} close={() => setLink(null)} />}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Safras futuras (cards, calendário e tabela)                          */
/* ------------------------------------------------------------------ */

const fCrops = ["Todas as culturas", ...Array.from(new Set(futureHarvests.map((h) => h.culture)))];
const fComm = ["Todas as comunidades", ...Array.from(new Set(futureHarvests.map((h) => h.community)))];

export function FutureCropsPage() {
  const { go } = useShell();
  const [view, setView] = useUiState("fut.view", "cards");
  const [q, setQ] = useUiState("fut.q", "");
  const [crop, setCrop] = useUiState("fut.crop", fCrops[0]);
  const [comm, setComm] = useUiState("fut.comm", fComm[0]);
  const [cursor, setCursor] = useUiState("fut.cursor", "2026-12");
  const [detail, setDetail] = useState<FutureHarvest | null>(null);
  const [link, setLink] = useState<{ producerId: string; harvestId: string } | null>(null);
  const list = futureHarvests.filter((h) => matches(q, h.culture, h.community, producerById(h.producerId)?.name ?? "") && (crop === fCrops[0] || h.culture === crop) && (comm === fComm[0] || h.community === comm));
  const clear = () => {
    setQ("");
    setCrop(fCrops[0]);
    setComm(fComm[0]);
  };
  const [cy, cm] = cursor.split("-").map(Number);
  const monthStart = new Date(cy, cm - 1, 1);
  const days = new Date(cy, cm, 0).getDate();
  const blanks = monthStart.getDay();
  const cells: (number | null)[] = [...Array(blanks).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const iso = (d: number) => toISO(new Date(cy, cm - 1, d));
  const shift = (n: number) => {
    const d = new Date(cy, cm - 1 + n, 1);
    setCursor(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
  };
  const inMonth = list.filter((h) => h.start <= iso(days) && h.end >= iso(1));
  const card = (h: FutureHarvest) => {
    const pr = producerById(h.producerId);
    return (
      <article className="future-card crop-card" key={h.id} aria-label={`Safra futura de ${h.culture}`}>
        <div className="card-body">
          <div className="card-head">
            <span className="crop-symbol">
              <Icon name="leaf" />
            </span>
            <div>
              <h3>{h.culture}</h3>
              <p>{pr?.name}</p>
            </div>
            <Chip>{fmtTons(h.volumeT)}</Chip>
          </div>
          <MetaGrid items={[["Comunidade", h.community], ["Colheita", `${fmtDay(h.start)} a ${fmtDay(h.end)}`]]} />
          <p className="panel-text">{h.note}</p>
        </div>
        <div className="card-actions">
          <Button onClick={() => setDetail(h)} ariaLabel={`Ver detalhes: ${h.culture} de ${pr?.name}`}>
            Ver detalhes
          </Button>
          <Button kind="secondary" onClick={() => setLink({ producerId: h.producerId, harvestId: h.id })} ariaLabel={`Vincular a uma demanda: ${h.culture}`}>
            Vincular a uma demanda
          </Button>
        </div>
      </article>
    );
  };
  return (
    <>
      <PageHead
        title="Safras futuras"
        description="Veja o que será colhido nas próximas semanas e planeje suas compras."
        action={<ViewToggle value={view} onChange={setView} options={[{ id: "cards", label: "Cards", icon: "grid" }, { id: "calendario", label: "Calendário", icon: "calendar" }, { id: "tabela", label: "Tabela", icon: "table" }]} />}
      />
      <FilterBar search={q} onSearch={setQ} onClear={clear} placeholder="Buscar cultura, comunidade ou produtor" filters={[{ label: "Cultura", value: crop, onChange: setCrop, options: fCrops }, { label: "Comunidade", value: comm, onChange: setComm, options: fComm }]} />
      <ResultCount shown={list.length} total={futureHarvests.length} noun="safras futuras" />
      {!list.length ? (
        <NoResults onClear={clear} />
      ) : view === "cards" ? (
        <div className="card-grid">{list.map(card)}</div>
      ) : view === "tabela" ? (
        <DataTable
          caption="Safras futuras"
          rows={list}
          rowKey={(h) => h.id}
          columns={[
            { header: "Cultura", primary: true, cell: (h) => h.culture },
            { header: "Produtor", cell: (h) => producerById(h.producerId)?.name },
            { header: "Comunidade", cell: (h) => h.community },
            { header: "Volume", cell: (h) => fmtTons(h.volumeT) },
            { header: "Colheita", cell: (h) => `${fmtDate(h.start)} a ${fmtDate(h.end)}` },
            { header: "Ações", cell: (h) => <div className="table-actions table-actions-wrap"><button type="button" onClick={() => setDetail(h)} aria-label={`Ver detalhes: ${h.culture}`}>Ver detalhes</button><button type="button" onClick={() => setLink({ producerId: h.producerId, harvestId: h.id })} aria-label={`Vincular a uma demanda: ${h.culture}`}>Vincular</button></div> },
          ]}
        />
      ) : (
        <div className="calendar-view">
          <header>
            <Button kind="secondary" icon="back" onClick={() => shift(-1)} ariaLabel="Mês anterior">
              Anterior
            </Button>
            <h2 aria-live="polite">{fmtMonthYear(cy, cm - 1)}</h2>
            <Button kind="secondary" onClick={() => shift(1)} ariaLabel="Próximo mês">
              Próximo <Icon name="arrow" size={18} />
            </Button>
          </header>
          <div className="cal-grid cal-desktop" role="grid" aria-label={`Calendário de ${fmtMonthYear(cy, cm - 1)}`}>
            {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
              <div className="cal-dow" role="columnheader" key={d}>
                {d}
              </div>
            ))}
            {cells.map((d, i) =>
              d === null ? (
                <div className="cal-day blank" key={`b${i}`} />
              ) : (
                <div className={`cal-day ${iso(d) === DEMO_TODAY ? "today" : ""}`} role="gridcell" key={d}>
                  <b>{d}</b>
                  {list.filter((h) => h.start === iso(d)).map((h) => (
                    <button type="button" className="cal-event" key={h.id} onClick={() => setDetail(h)} aria-label={`${h.culture} de ${producerById(h.producerId)?.name}, início da colheita em ${fmtDate(h.start)}`}>
                      {h.culture}
                    </button>
                  ))}
                </div>
              ),
            )}
          </div>
          <div className="cal-list">
            <h3 className="section-title">Colheitas em {fmtMonthYear(cy, cm - 1)}</h3>
            {inMonth.length ? (
              <ul className="row-list">
                {inMonth.map((h) => (
                  <li key={h.id}>
                    <button type="button" className="row-item" onClick={() => setDetail(h)}>
                      <span className="row-text">
                        <strong>
                          {h.culture} — {producerById(h.producerId)?.name}
                        </strong>
                        <small>
                          {fmtDate(h.start)} a {fmtDate(h.end)} • {fmtTons(h.volumeT)}
                        </small>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="panel-text">Nenhuma colheita prevista neste mês para os filtros escolhidos.</p>
            )}
          </div>
        </div>
      )}
      {detail && (
        <Modal title={`${detail.culture} — ${producerById(detail.producerId)?.name}`} close={() => setDetail(null)}>
          <MetaGrid items={[["Comunidade", detail.community], ["Volume previsto", fmtTons(detail.volumeT)], ["Início da colheita", fmtDate(detail.start)], ["Fim da colheita", fmtDate(detail.end)]]} />
          <p className="panel-text">{detail.note}</p>
          <div className="dialog-actions">
            <Button
              kind="secondary"
              onClick={() => {
                const pid = detail.producerId;
                setDetail(null);
                go("produtor", pid);
              }}
            >
              Ver perfil do produtor
            </Button>
            <Button
              onClick={() => {
                setLink({ producerId: detail.producerId, harvestId: detail.id });
                setDetail(null);
              }}
            >
              Vincular a uma demanda
            </Button>
          </div>
        </Modal>
      )}
      {link && <LinkModal producerId={link.producerId} harvestId={link.harvestId} close={() => setLink(null)} />}
      <DemoNote>As datas de colheita são previsões demonstrativas.</DemoNote>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Negociações                                                          */
/* ------------------------------------------------------------------ */

const negFlow: NegotiationStatus[] = ["Aguardando resposta", "Em conversa", "Contato autorizado", "Concluída"];

export function NegotiationsPage() {
  const { go } = useShell();
  const { data, update, toast } = useApp();
  const [tab, setTab] = useUiState("neg.tab", "Aguardando resposta");
  const [cancel, setCancel] = useState<Negotiation | null>(null);
  const statuses: NegotiationStatus[] = ["Aguardando resposta", "Em conversa", "Contato autorizado", "Concluída", "Cancelada"];
  const list = data.negotiations.filter((n) => n.status === tab);
  const setStatus = (n: Negotiation, status: NegotiationStatus, note: string) => {
    update((d) => ({ ...d, negotiations: d.negotiations.map((x) => (x.id === n.id ? { ...x, status, note, updatedAt: DEMO_TODAY } : x)) }));
    toast(`Negociação: ${status.toLowerCase()}.`, status === "Cancelada" ? "info" : "success");
  };
  return (
    <>
      <PageHead title="Negociações" description="Acompanhe cada conversa com produtores, do primeiro contato até a entrega." />
      <Notice tone="info" icon="shield" title="Sem pagamento na plataforma">
        A AgroConecta apenas aproxima compradores e produtores. Valores, pagamento e entrega são combinados diretamente entre as partes.
      </Notice>
      <Tabs label="Situação das negociações" value={tab} onChange={setTab} items={statuses.map((s) => ({ id: s, label: s, count: data.negotiations.filter((n) => n.status === s).length }))} />
      {list.length ? (
        <div className="list-cards">
          {list.map((n) => {
            const p = producerById(n.producerId);
            const nextIdx = negFlow.indexOf(n.status) + 1;
            const next = nextIdx > 0 && nextIdx < negFlow.length ? negFlow[nextIdx] : null;
            return (
              <article className="detail-card neg-card" key={n.id}>
                <div className="card-head">
                  <span className="crop-symbol">
                    <Icon name="message" />
                  </span>
                  <div>
                    <h3>
                      {n.product} — {n.volume}
                    </h3>
                    <p>
                      {p?.name} • atualizado {fmtWhen(n.updatedAt)}
                    </p>
                  </div>
                  <AutoBadge text={n.status} />
                </div>
                <p>{n.note}</p>
                {n.status === "Contato autorizado" && (
                  <div className="privacy-note">
                    <Icon name="check" />
                    <p>Contato liberado pelo produtor. Telefone demonstrativo: (81) 90000-0000. Combine os detalhes diretamente com ele.</p>
                  </div>
                )}
                <div className="card-actions compact">
                  {p && (
                    <Button kind="secondary" onClick={() => go("produtor", p.id)}>
                      Ver produtor
                    </Button>
                  )}
                  {n.demandId && data.demands.some((d) => d.id === n.demandId) && (
                    <Button kind="secondary" onClick={() => go("demanda", n.demandId)}>
                      Ver demanda
                    </Button>
                  )}
                  {next && (
                    <Button onClick={() => setStatus(n, next, next === "Em conversa" ? "Produtor respondeu. Conversa iniciada." : next === "Contato autorizado" ? "Contato liberado pelo produtor." : "Entrega realizada.")}>
                      {next === "Em conversa" ? "Marcar como em conversa" : next === "Contato autorizado" ? "Simular autorização de contato" : "Marcar como concluída"}
                    </Button>
                  )}
                  {n.status !== "Concluída" && n.status !== "Cancelada" && (
                    <Button kind="danger-outline" onClick={() => setCancel(n)}>
                      Cancelar negociação
                    </Button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <Empty icon="message" title="Nada por aqui" text={`Nenhuma negociação em “${tab}”.`} action={<Button onClick={() => go("produtores")}>Encontrar produtores</Button>} />
      )}
      {cancel && (
        <ConfirmDialog
          danger
          title="Cancelar negociação?"
          text={`A negociação de ${cancel.product} com ${producerById(cancel.producerId)?.name} será movida para Canceladas.`}
          confirmLabel="Cancelar negociação"
          onCancel={() => setCancel(null)}
          onConfirm={() => {
            setStatus(cancel, "Cancelada", "Cancelada pelo comprador.");
            setCancel(null);
          }}
        />
      )}
    </>
  );
}

