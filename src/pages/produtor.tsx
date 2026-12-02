import { useState } from "react";
import { DEMO_TODAY, opportunities, publicCalls } from "../data/seed";
import { addDays, baseCulture, cycleDays, fmtDate, fmtNum, fmtQty, harvestLabel, matches, plural, sameCulture, toTons, uid, daysUntil } from "../lib/format";
import { useApp, useUiState } from "../state/store";
import { useShell } from "../state/shell";
import type { Crop, CropStatus, Opportunity, Unit } from "../types";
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
  Progress,
  RecommendedItem,
  RecommendedList,
  ResultCount,
  Stat,
  Stepper,
  Success,
  Tabs,
  ViewToggle,
} from "../ui";
import { useRoleAlerts } from "./common";

const cultureFilterOptions = ["Todas as culturas", "Tomate", "Feijão", "Coentro", "Milho", "Alface"];
const statusFilterOptions = ["Todos os status", "Ativa", "Prazo próximo", "Pronta para colher", "Finalizada"];

function progressNote(c: Crop) {
  return c.progress === 100 ? "Ciclo concluído" : `${c.progress}% do ciclo concluído`;
}

/* ------------------------------------------------------------------ */
/* Dashboard                                                            */
/* ------------------------------------------------------------------ */

export function ProducerDashboard() {
  const { go, startReading } = useShell();
  const { data, prefs, profile } = useApp();
  const alerts = useRoleAlerts();
  const active = data.crops.filter((c) => c.status !== "Finalizada");
  const volumeT = active.reduce((s, c) => s + toTons(c.quantity, c.unit), 0);
  const unread = alerts.filter((a) => !data.readAlerts.includes(a.id)).length;
  const soon = [...active].sort((a, b) => a.harvestDate.localeCompare(b.harvestDate))[0];
  const firstName = profile.name;
  const recommended = [...opportunities].sort((a, b) => b.match - a.match).slice(0, 3);

  if (prefs.simple) {
    const actions: [string, string, string, () => void][] = [
      ["plus", "Cadastrar plantio", "Conte o que você plantou.", () => go("plantio")],
      ["leaf", "Ver minhas safras", "Acompanhe o que está crescendo.", () => go("safras")],
      ["search", "Encontrar compradores", "Veja quem procura seus produtos.", () => go("oportunidades")],
      ["bell", "Ver alertas", `Você tem ${unread} avisos novos.`, () => go("alertas")],
      ["truck", "Buscar transporte", "Encontre uma viagem compartilhada.", () => go("logistica")],
      ["speaker", "Ouvir informações", "Escute o resumo desta página.", startReading],
    ];
    return (
      <div className="simple-dashboard">
        <PageHead eyebrow="Modo simples" title={`Olá, ${firstName}`} description="Escolha o que você quer fazer." />
        <div className="simple-summary">
          <Icon name="leaf" size={34} />
          <div>
            <strong>Você tem {active.length} safras ativas</strong>
            <p>{soon ? `${soon.culture}: ${harvestLabel(soon.harvestDate, soon.progress).toLowerCase()}.` : "Cadastre seu primeiro plantio."}</p>
          </div>
        </div>
        <div className="simple-action-grid">
          {actions.map(([icon, title, text, run]) => (
            <article key={title}>
              <Icon name={icon} size={34} />
              <h2>{title}</h2>
              <p>{text}</p>
              <Button onClick={run}>{title}</Button>
            </article>
          ))}
        </div>
        <div className="plain-language-note">
          <Icon name="wifi" />
          <strong>Sem internet?</strong>
          <span>Os dados são salvos neste aparelho e enviados quando a internet voltar.</span>
        </div>
      </div>
    );
  }

  return (
    <>
      <PageHead
        eyebrow="Visão geral"
        title={`Bom dia, ${firstName}`}
        description="Veja como estão suas safras e as oportunidades desta semana."
        action={
          <Button icon="plus" onClick={() => go("plantio")}>
            Cadastrar plantio
          </Button>
        }
      />
      <div className="weather-card">
        <div>
          <span className="weather-icon">
            <Icon name="cloud" size={32} />
          </span>
          <div>
            <span>Clima agora em Caruaru (demonstrativo)</span>
            <strong>24°C</strong>
            <small>Parcialmente nublado • 72% de umidade</small>
          </div>
        </div>
        <div className="handling">
          <span>Condição para manejo</span>
          <strong>
            <Icon name="check" /> Favorável
          </strong>
          <small>Boa janela até as 16h</small>
        </div>
      </div>
      <div className="stats-grid">
        <Stat icon="leaf" label="Safras ativas" value={String(active.length)} detail={plural(active.filter((c) => daysUntil(c.harvestDate) <= 7).length, "colheita próxima", "colheitas próximas")} onClick={() => go("safras")} />
        <Stat icon="box" label="Volume estimado" value={`${fmtNum(volumeT, 1)} t`} detail="Total das safras ativas" onClick={() => go("safras")} />
        <Stat icon="search" label="Oportunidades" value={String(opportunities.length)} detail={`${opportunities.filter((o) => o.match >= 90).length} com alto encaixe`} onClick={() => go("oportunidades")} />
        <Stat icon="bell" label="Alertas" value={String(unread)} detail={unread ? "Requer atenção" : "Tudo em dia"} tone="yellow" onClick={() => go("alertas")} />
      </div>
      <div className="dashboard-grid">
        <Panel title="Progresso das safras" action={<PanelLink onClick={() => go("safras")}>Ver todas</PanelLink>}>
          <ul className="row-list">
            {active.slice(0, 4).map((c) => (
              <li key={c.id}>
                <button type="button" className="row-item crop-progress-row" onClick={() => go("safra", c.id)}>
                  <span className="row-text">
                    <strong>{c.culture}</strong>
                    <small>
                      {c.location} • {harvestLabel(c.harvestDate, c.progress)}
                    </small>
                    <Progress compact label="Progresso do ciclo" value={c.progress} />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="Oportunidades recomendadas" action={<PanelLink onClick={() => go("oportunidades")}>Ver todas</PanelLink>}>
          <RecommendedList>
            {recommended.map((o) => (
              <RecommendedItem key={o.id} percent={o.match} name={o.buyer} details={`${o.culture} • ${fmtQty(o.quantity, o.unit)}`} badge="Comprador verificado" actionLabel="Ver detalhes" onAction={() => go("oportunidade", o.id)} />
            ))}
          </RecommendedList>
        </Panel>
      </div>
      <div className="quick-actions">
        <button type="button" onClick={() => go("plantio")}>
          <Icon name="plus" />
          <span>
            <strong>Cadastrar plantio</strong>
            <small>Registre uma nova safra</small>
          </span>
        </button>
        <button type="button" onClick={() => go("oportunidades")}>
          <Icon name="search" />
          <span>
            <strong>Ver compradores</strong>
            <small>{opportunities.length} oportunidades para você</small>
          </span>
        </button>
        <button type="button" onClick={() => go("logistica")}>
          <Icon name="truck" />
          <span>
            <strong>Buscar transporte</strong>
            <small>Compartilhe uma rota</small>
          </span>
        </button>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Minhas safras                                                        */
/* ------------------------------------------------------------------ */

function cropTone(s: CropStatus) {
  return s;
}

export function CropCard({ crop, onDetail, onOpp, onEdit, onDelete }: { crop: Crop; onDetail: () => void; onOpp: () => void; onEdit: () => void; onDelete: () => void }) {
  return (
    <article className="crop-card" aria-label={`Safra de ${crop.culture}`}>
      <div className="card-body">
        <div className="card-head">
          <span className="crop-symbol">
            <Icon name="leaf" />
          </span>
          <div>
            <h3>{crop.culture}</h3>
            <p>{crop.variety}</p>
          </div>
          <AutoBadge text={cropTone(crop.status)} />
        </div>
        <MetaGrid
          items={[
            ["Localização", crop.location],
            ["Quantidade prevista", fmtQty(crop.quantity, crop.unit)],
            ["Colheita prevista", fmtDate(crop.harvestDate)],
            ["Área plantada", `${fmtNum(crop.area, 1)} ${crop.areaUnit}`],
          ]}
        />
        <Progress value={crop.progress} />
      </div>
      <div className="card-actions" role="group" aria-label={`Ações da safra de ${crop.culture}`}>
        <Button onClick={onDetail} ariaLabel={`Ver detalhes: ${crop.culture}`}>
          Ver detalhes
        </Button>
        <Button kind="secondary" onClick={onOpp} ariaLabel={`Ver oportunidades: ${crop.culture}`}>
          Ver oportunidades
        </Button>
        <Button kind="ghost" icon="edit" onClick={onEdit} ariaLabel={`Editar: ${crop.culture}`}>
          Editar
        </Button>
        <Button kind="danger-outline" icon="trash" onClick={onDelete} ariaLabel={`Excluir: ${crop.culture}`}>
          Excluir
        </Button>
      </div>
    </article>
  );
}

function EditCropModal({ crop, close }: { crop: Crop; close: () => void }) {
  const { update, toast } = useApp();
  const [qty, setQty] = useState(String(crop.quantity));
  const [harvest, setHarvest] = useState(crop.harvestDate);
  const [status, setStatus] = useState<string>(crop.status);
  const [progress, setProgress] = useState(String(crop.progress));
  const [err, setErr] = useState<string[]>([]);
  const save = () => {
    const e: string[] = [];
    const q = Number(qty.replace(",", "."));
    const p = Number(progress);
    if (!(q > 0)) e.push("Quantidade prevista: digite um número maior que zero.");
    if (!harvest) e.push("Colheita prevista: informe uma data.");
    if (!(p >= 0 && p <= 100)) e.push("Progresso do ciclo: digite um valor entre 0 e 100.");
    setErr(e);
    if (e.length) return;
    update((d) => ({ ...d, crops: d.crops.map((c) => (c.id === crop.id ? { ...c, quantity: q, harvestDate: harvest, status: status as CropStatus, progress: p } : c)) }));
    toast("Safra atualizada.");
    close();
  };
  return (
    <Modal title={`Editar safra: ${crop.culture}`} close={close} initialFocusSelector="input">
      <ErrorSummary errors={err} />
      <div className="form-grid">
        <Field label="Quantidade prevista" required value={qty} onChange={setQty} inputMode="decimal" help={`Em ${crop.unit}.`} />
        <Field label="Colheita prevista" required type="date" value={harvest} onChange={setHarvest} />
        <Field label="Situação" as="select" value={status} onChange={setStatus} options={["Ativa", "Prazo próximo", "Pronta para colher", "Finalizada"]} />
        <Field label="Progresso do ciclo (%)" value={progress} onChange={setProgress} inputMode="numeric" />
      </div>
      <div className="dialog-actions">
        <Button kind="secondary" onClick={close}>
          Cancelar
        </Button>
        <Button onClick={save}>Salvar alterações</Button>
      </div>
    </Modal>
  );
}

export function CropsPage() {
  const { go } = useShell();
  const { data, update, toast } = useApp();
  const [q, setQ] = useUiState("crops.q", "");
  const [culture, setCulture] = useUiState("crops.culture", cultureFilterOptions[0]);
  const [status, setStatus] = useUiState("crops.status", statusFilterOptions[0]);
  const [view, setView] = useUiState("crops.view", "cards");
  const [, setOppQ] = useUiState("opp.q", "");
  const [edit, setEdit] = useState<Crop | null>(null);
  const [del, setDel] = useState<Crop | null>(null);
  const clear = () => {
    setQ("");
    setCulture(cultureFilterOptions[0]);
    setStatus(statusFilterOptions[0]);
  };
  const list = data.crops.filter(
    (c) =>
      matches(q, c.culture, c.variety, c.location) &&
      (culture === cultureFilterOptions[0] || sameCulture(c.culture, culture)) &&
      (status === statusFilterOptions[0] || c.status === status),
  );
  const openOpps = (c: Crop) => {
    setOppQ(baseCulture(c.culture));
    go("oportunidades");
  };
  return (
    <>
      <PageHead
        title="Minhas safras"
        description="Acompanhe cada plantio, a colheita prevista e as oportunidades relacionadas."
        action={
          <>
            <ViewToggle
              value={view}
              onChange={setView}
              options={[
                { id: "cards", label: "Cards", icon: "grid" },
                { id: "tabela", label: "Tabela", icon: "table" },
              ]}
            />
            <Button icon="plus" onClick={() => go("plantio")}>
              Cadastrar plantio
            </Button>
          </>
        }
      />
      <FilterBar
        search={q}
        onSearch={setQ}
        onClear={clear}
        filters={[
          { label: "Cultura", value: culture, onChange: setCulture, options: cultureFilterOptions },
          { label: "Status", value: status, onChange: setStatus, options: statusFilterOptions },
        ]}
      />
      <ResultCount shown={list.length} total={data.crops.length} noun="safras" />
      {!data.crops.length ? (
        <Empty icon="leaf" title="Você ainda não cadastrou safras" text="Cadastre o primeiro plantio para acompanhar a colheita." action={<Button onClick={() => go("plantio")}>Cadastrar plantio</Button>} />
      ) : !list.length ? (
        <NoResults onClear={clear} />
      ) : view === "cards" ? (
        <div className="card-grid">
          {list.map((c) => (
            <CropCard key={c.id} crop={c} onDetail={() => go("safra", c.id)} onOpp={() => openOpps(c)} onEdit={() => setEdit(c)} onDelete={() => setDel(c)} />
          ))}
        </div>
      ) : (
        <DataTable
          caption="Minhas safras"
          rows={list}
          rowKey={(c) => c.id}
          columns={[
            { header: "Cultura", primary: true, cell: (c) => `${c.culture} (${c.variety})` },
            { header: "Local", cell: (c) => c.location },
            { header: "Quantidade", cell: (c) => fmtQty(c.quantity, c.unit) },
            { header: "Colheita", cell: (c) => fmtDate(c.harvestDate) },
            { header: "Progresso", cell: (c) => progressNote(c) },
            { header: "Status", cell: (c) => <AutoBadge text={c.status} /> },
            {
              header: "Ações",
              cell: (c) => (
                <div className="table-actions">
                  <button type="button" onClick={() => go("safra", c.id)} aria-label={`Ver detalhes: ${c.culture}`}>
                    Ver detalhes
                  </button>
                  <button type="button" onClick={() => setEdit(c)} aria-label={`Editar: ${c.culture}`}>
                    Editar
                  </button>
                  <button type="button" className="danger" onClick={() => setDel(c)} aria-label={`Excluir: ${c.culture}`}>
                    Excluir
                  </button>
                </div>
              ),
            },
          ]}
        />
      )}
      {edit && <EditCropModal crop={edit} close={() => setEdit(null)} />}
      {del && (
        <ConfirmDialog
          danger
          title="Excluir safra?"
          text={`A safra de ${del.culture} (${del.location}) será removida da sua lista. Você poderá restaurar os dados de demonstração em Configurações.`}
          confirmLabel="Excluir safra"
          onCancel={() => setDel(null)}
          onConfirm={() => {
            update((d) => ({ ...d, crops: d.crops.filter((c) => c.id !== del.id) }));
            toast(`Safra de ${del.culture} excluída.`, "info");
            setDel(null);
          }}
        />
      )}
    </>
  );
}

export function CropDetailPage() {
  const { go, id } = useShell();
  const { data, update, toast } = useApp();
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const [, setOppQ] = useUiState("opp.q", "");
  const crop = data.crops.find((c) => c.id === id);
  if (!crop)
    return (
      <>
        <PageHead title="Safra não encontrada" back={() => go("safras")} />
        <Empty icon="leaf" title="Esta safra não existe mais" text="Ela pode ter sido excluída." action={<Button onClick={() => go("safras")}>Voltar para Minhas safras</Button>} />
      </>
    );
  const related = opportunities.filter((o) => sameCulture(o.culture, crop.culture));
  return (
    <>
      <PageHead eyebrow="Detalhe da safra" title={`${crop.culture} — ${crop.variety}`} description={`${crop.location}, ${crop.community}`} back={() => go("safras")} action={<AutoBadge text={crop.status} />} />
      <div className="detail-layout">
        <section className="detail-card">
          <MetaGrid
            cols={3}
            items={[
              ["Quantidade prevista", fmtQty(crop.quantity, crop.unit)],
              ["Colheita prevista", `${fmtDate(crop.harvestDate)} — ${harvestLabel(crop.harvestDate, crop.progress)}`],
              ["Data do plantio", fmtDate(crop.plantDate)],
              ["Área plantada", `${fmtNum(crop.area, 1)} ${crop.areaUnit}`],
              ["Sistema de cultivo", crop.system],
              ["Comunidade", crop.community],
            ]}
          />
          <h3>Progresso do ciclo</h3>
          <Progress value={crop.progress} />
          <h3>Oportunidades relacionadas</h3>
          {related.length ? (
            <ul className="row-list">
              {related.map((o) => (
                <li key={o.id}>
                  <button type="button" className="row-item" onClick={() => go("oportunidade", o.id)}>
                    <span className="row-text">
                      <strong>{o.title}</strong>
                      <small>
                        {o.buyer} • {fmtQty(o.quantity, o.unit)} • até {fmtDate(o.deadline)}
                      </small>
                    </span>
                    <span className="row-meta">{o.match}% compatível</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-text">Ainda não há oportunidades para esta cultura.</p>
          )}
        </section>
        <aside className="detail-side">
          <h3>Ações</h3>
          <Button
            onClick={() => {
              setOppQ(baseCulture(crop.culture));
              go("oportunidades");
            }}
            icon="search"
          >
            Ver oportunidades
          </Button>
          <Button kind="secondary" icon="edit" onClick={() => setEdit(true)}>
            Editar safra
          </Button>
          <Button kind="danger-outline" icon="trash" onClick={() => setDel(true)}>
            Excluir safra
          </Button>
        </aside>
      </div>
      {edit && <EditCropModal crop={crop} close={() => setEdit(false)} />}
      {del && (
        <ConfirmDialog
          danger
          title="Excluir safra?"
          text={`A safra de ${crop.culture} será removida da sua lista.`}
          confirmLabel="Excluir safra"
          onCancel={() => setDel(false)}
          onConfirm={() => {
            update((d) => ({ ...d, crops: d.crops.filter((c) => c.id !== crop.id) }));
            toast(`Safra de ${crop.culture} excluída.`, "info");
            go("safras");
          }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Cadastrar plantio                                                    */
/* ------------------------------------------------------------------ */

interface PlantingForm {
  culture: string;
  variety: string;
  area: string;
  areaUnit: string;
  system: string;
  quantity: string;
  unit: string;
  plantDate: string;
  property: string;
  reference: string;
}
const emptyPlanting: PlantingForm = {
  culture: "Tomate",
  variety: "",
  area: "",
  areaUnit: "ha",
  system: "Convencional",
  quantity: "",
  unit: "kg",
  plantDate: DEMO_TODAY,
  property: "Sítio Boa Esperança",
  reference: "",
};

export function PlantingPage() {
  const { go } = useShell();
  const { data, update, toast, profile } = useApp();
  const draft = data.drafts.plantio as PlantingForm | undefined;
  const [form, setForm] = useState<PlantingForm>(draft ?? emptyPlanting);
  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState<Crop | null>(null);
  const [offline, setOffline] = useState(false);
  const set = (k: keyof PlantingForm) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const steps = [
    { title: "Cultura e área", description: "O que e quanto" },
    { title: "Produção", description: "Quantidade e datas" },
    { title: "Localização", description: "Onde fica" },
  ];
  const harvest = addDays(form.plantDate || DEMO_TODAY, cycleDays[form.culture] ?? 60);

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 1) {
      if (!(Number(form.area.replace(",", ".")) > 0)) e.area = "Informe a área plantada com um número maior que zero. Exemplo: 0,8.";
    }
    if (s === 2) {
      if (!(Number(form.quantity.replace(",", ".")) > 0)) e.quantity = "Informe a quantidade prevista com um número maior que zero. Exemplo: 1800.";
      if (!form.plantDate) e.plantDate = "Informe a data do plantio.";
    }
    if (s === 3 && !form.property.trim()) e.property = "Informe o nome da propriedade.";
    setErrors(e);
    return !Object.values(e).some(Boolean);
  };
  const next = () => validate(step) && setStep(step + 1);
  const finish = () => {
    if (!validate(3)) return;
    const crop: Crop = {
      id: uid("c"),
      culture: form.culture,
      variety: form.variety.trim() || "Não informada",
      status: "Ativa",
      location: form.property,
      community: profile.community || "Serrote dos Bois",
      quantity: Number(form.quantity.replace(",", ".")),
      unit: form.unit as Unit,
      harvestDate: harvest,
      plantDate: form.plantDate,
      area: Number(form.area.replace(",", ".")),
      areaUnit: form.areaUnit as "ha" | "tarefa",
      progress: 5,
      system: form.system,
      reference: form.reference || undefined,
    };
    update((d) => {
      const drafts = { ...d.drafts };
      delete drafts.plantio;
      return { ...d, crops: [crop, ...d.crops], drafts };
    });
    setDone(crop);
    toast(offline ? "Plantio salvo neste aparelho (modo offline demonstrativo)." : "Plantio cadastrado.");
  };
  const saveDraft = () => {
    update((d) => ({ ...d, drafts: { ...d.drafts, plantio: form } }));
    toast("Rascunho salvo neste aparelho.", "info");
  };

  if (done)
    return (
      <Success
        title="Plantio cadastrado!"
        text={offline ? "Os dados foram salvos no aparelho e seriam sincronizados quando a internet voltasse." : `Sua safra de ${done.culture.toLowerCase()} já aparece em Minhas safras.`}
        action={
          <>
            <Button onClick={() => go("safras")}>Ver minhas safras</Button>
            <Button kind="secondary" onClick={() => go("safra", done.id)}>
              Ver detalhes da safra
            </Button>
          </>
        }
      />
    );
  const summaryKg = `${form.quantity || "—"} ${form.unit}`;
  return (
    <>
      <PageHead title="Cadastrar novo plantio" description="Informe os dados da produção. Você pode salvar um rascunho e continuar depois." back={() => go("safras")} />
      <Stepper steps={steps} current={step} label="Etapas do cadastro de plantio" />
      <div className="form-layout">
        <section className="form-card">
          {offline && <Notice tone="warning" icon="wifi" title="Sem internet. Você pode continuar.">Dados salvos neste aparelho. O envio seria feito quando a conexão voltasse.</Notice>}
          <h2>{["Cultura e área", "Dados da produção", "Onde fica o plantio?"][step - 1]}</h2>
          <p className="form-lead">{["Conte o que está cultivando e o tamanho da área.", "Esses dados ajudam a prever sua colheita.", "Sua localização exata nunca será exibida publicamente."][step - 1]}</p>
          <ErrorSummary errors={Object.values(errors).filter(Boolean)} />
          <div className="form-grid">
            {step === 1 && (
              <>
                <Field label="Cultura" required as="select" value={form.culture} onChange={set("culture")} options={["Tomate", "Milho", "Feijão", "Macaxeira", "Coentro", "Alface", "Inhame"]} help="Escolha o principal produto deste plantio." />
                <Field label="Variedade" value={form.variety} onChange={set("variety")} placeholder="Ex.: Cereja" help="Se não souber, escreva “não sei”." />
                <Field label="Área plantada" required value={form.area} onChange={set("area")} inputMode="decimal" placeholder="Ex.: 0,8" help="Digite apenas números." error={errors.area} />
                <Field label="Unidade da área" required as="select" value={form.areaUnit} onChange={set("areaUnit")} options={[{ value: "ha", label: "Hectare (ha)" }, { value: "tarefa", label: "Tarefa" }]} />
                <Field label="Sistema de cultivo" required as="select" value={form.system} onChange={set("system")} options={["Convencional", "Agroecológico", "Orgânico certificado"]} />
              </>
            )}
            {step === 2 && (
              <>
                <Field label="Quantidade prevista" required value={form.quantity} onChange={set("quantity")} inputMode="decimal" placeholder="Ex.: 1800" help="Informe quanto espera colher." error={errors.quantity} />
                <Field label="Unidade" required as="select" value={form.unit} onChange={set("unit")} options={[{ value: "kg", label: "Quilogramas (kg)" }, { value: "t", label: "Toneladas (t)" }, { value: "maços", label: "Maços" }, { value: "unidades", label: "Unidades" }]} />
                <Field label="Data do plantio" required type="date" value={form.plantDate} onChange={set("plantDate")} error={errors.plantDate} />
                <Field label="Ciclo médio" value={`${cycleDays[form.culture] ?? 60} dias`} readOnly />
                <Field label="Previsão automática da colheita" value={fmtDate(harvest)} readOnly />
              </>
            )}
            {step === 3 && (
              <>
                <Field label="Propriedade" required value={form.property} onChange={set("property")} error={errors.property} />
                <Field label="Comunidade" value={profile.community} readOnly />
                <Field label="Município" value="Caruaru — PE" readOnly />
                <Field label="Ponto de referência" value={form.reference} onChange={set("reference")} placeholder="Ex.: Próximo à associação" />
              </>
            )}
          </div>
          <div className="form-actions">
            <div>
              <Button kind="ghost" icon="wifi" onClick={() => setOffline(!offline)}>
                {offline ? "Modo offline ligado" : "Demonstrar modo offline"}
              </Button>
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
              {step < 3 ? <Button onClick={next}>Continuar</Button> : <Button onClick={finish}>Cadastrar plantio</Button>}
            </div>
          </div>
        </section>
        <aside className="tip-card">
          <span>
            <Icon name="leaf" />
          </span>
          <h3>Dica simples</h3>
          <p>{step === 1 ? "Se não souber a variedade, você pode escrever “não sei” e completar depois." : step === 2 ? "Use uma estimativa aproximada. Ela poderá ser atualizada durante o ciclo." : "Informe apenas um ponto de referência, nunca dados que exponham sua propriedade."}</p>
          <div className="summary">
            <strong>Resumo</strong>
            <span>
              {form.culture}
              {form.variety ? ` ${form.variety}` : ""}
            </span>
            <span>{form.area ? `${form.area} ${form.areaUnit}` : "Área a informar"}</span>
            <span>{summaryKg} previstos</span>
          </div>
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Oportunidades                                                        */
/* ------------------------------------------------------------------ */

const oppKinds = ["Todos os tipos", "Comercial", "PNAE", "PAA"];
const oppSort = ["Maior compatibilidade", "Prazo mais próximo", "Menor distância"];

function OppCard({ o }: { o: Opportunity }) {
  const { go } = useShell();
  const { data, update, toast } = useApp();
  const f = data.opp[o.id] ?? {};
  const toggle = (k: "saved" | "interest") =>
    update((d) => ({ ...d, opp: { ...d.opp, [o.id]: { ...d.opp[o.id], [k]: !d.opp[o.id]?.[k] } } }));
  return (
    <article className="opportunity-card" aria-label={o.title}>
      <div className="rec-score">
        <span className="match-ring" aria-label={`${o.match}% compatível`}>
          <strong>{o.match}%</strong>
          <small>compatível</small>
        </span>
      </div>
      <div className="op-main">
        <h3>{o.title}</h3>
        <p>
          {o.buyer} • {o.place}
        </p>
        <div className="tag-row">
          <Chip>{fmtQty(o.quantity, o.unit)}</Chip>
          <Chip icon="calendar">até {fmtDate(o.deadline)}</Chip>
          <Chip icon="pin">{o.distanceKm} km</Chip>
          <Chip>{o.kind}</Chip>
          {f.interest && <AutoBadge text="Acompanhado" />}
          {f.saved && <Chip icon="star">Salva</Chip>}
        </div>
      </div>
      <div className="op-action">
        <Button onClick={() => go("oportunidade", o.id)} ariaLabel={`Ver detalhes: ${o.title}`}>
          Ver detalhes
        </Button>
        <Button
          kind="secondary"
          onClick={() => {
            toggle("interest");
            toast(f.interest ? "Interesse removido." : "Interesse registrado. O comprador será avisado (demonstração).", "info");
          }}
          ariaLabel={`${f.interest ? "Remover interesse" : "Tenho interesse"}: ${o.title}`}
        >
          {f.interest ? "Remover interesse" : "Tenho interesse"}
        </Button>
      </div>
    </article>
  );
}

export function OpportunitiesPage() {
  const { data } = useApp();
  const [q, setQ] = useUiState("opp.q", "");
  const [kind, setKind] = useUiState("opp.kind", oppKinds[0]);
  const [sort, setSort] = useUiState("opp.sort", oppSort[0]);
  const [tab, setTab] = useUiState("opp.tab", "todas");
  const clear = () => {
    setQ("");
    setKind(oppKinds[0]);
  };
  const list = opportunities
    .filter((o) => matches(q, o.title, o.buyer, o.culture, o.place) && (kind === oppKinds[0] || o.kind === kind))
    .filter((o) => tab === "todas" || (tab === "salvas" ? data.opp[o.id]?.saved : data.opp[o.id]?.interest))
    .sort((a, b) => (sort === oppSort[0] ? b.match - a.match : sort === oppSort[1] ? a.deadline.localeCompare(b.deadline) : a.distanceKm - b.distanceKm));
  return (
    <>
      <PageHead title="Oportunidades" description="Compradores que procuram o que você produz, ordenados pelo encaixe com suas safras." />
      <Tabs
        label="Filtrar oportunidades"
        value={tab}
        onChange={setTab}
        items={[
          { id: "todas", label: "Todas", count: opportunities.length },
          { id: "salvas", label: "Salvas", count: opportunities.filter((o) => data.opp[o.id]?.saved).length },
          { id: "interesse", label: "Com interesse", count: opportunities.filter((o) => data.opp[o.id]?.interest).length },
        ]}
      />
      <FilterBar search={q} onSearch={setQ} onClear={clear} filters={[{ label: "Tipo", value: kind, onChange: setKind, options: oppKinds }, { label: "Ordenar por", value: sort, onChange: setSort, options: oppSort }]} />
      <ResultCount shown={list.length} total={opportunities.length} noun="oportunidades" />
      {list.length ? (
        <div className="list-cards">
          {list.map((o) => (
            <OppCard key={o.id} o={o} />
          ))}
        </div>
      ) : (
        <NoResults onClear={clear} />
      )}
    </>
  );
}

export function OpportunityDetailPage() {
  const { go, id } = useShell();
  const { data, update, toast } = useApp();
  const o = opportunities.find((x) => x.id === id);
  if (!o)
    return (
      <>
        <PageHead title="Oportunidade não encontrada" back={() => go("oportunidades")} />
        <Empty icon="search" title="Não encontramos esta oportunidade" text="Volte para a lista e escolha outra." action={<Button onClick={() => go("oportunidades")}>Ver oportunidades</Button>} />
      </>
    );
  const f = data.opp[o.id] ?? {};
  const flip = (k: "saved" | "interest" | "contact") => update((d) => ({ ...d, opp: { ...d.opp, [o.id]: { ...d.opp[o.id], [k]: !d.opp[o.id]?.[k] } } }));
  const mine = data.crops.filter((c) => c.status !== "Finalizada" && sameCulture(c.culture, o.culture));
  return (
    <>
      <PageHead eyebrow={`Oportunidade ${o.kind}`} title={o.title} description={`${o.buyer} • ${o.place}`} back={() => go("oportunidades")} action={<span className="match-ring" aria-label={`${o.match}% compatível`}><strong>{o.match}%</strong><small>compatível</small></span>} />
      <div className="detail-layout">
        <section className="detail-card">
          <MetaGrid
            cols={3}
            items={[
              ["Quantidade", fmtQty(o.quantity, o.unit)],
              ["Prazo", fmtDate(o.deadline)],
              ["Frequência", o.frequency ?? "Entrega única"],
              ["Distância", `${o.distanceKm} km`],
              ["Transporte", o.transport],
              ["Tipo", o.kind],
            ]}
          />
          <h3>Requisitos</h3>
          <ul className="check-list">
            {o.requirements.map((r) => (
              <li key={r}>
                <Icon name="check" size={18} /> {r}
              </li>
            ))}
          </ul>
          <h3>Suas safras compatíveis</h3>
          {mine.length ? (
            <ul className="row-list">
              {mine.map((c) => (
                <li key={c.id}>
                  <button type="button" className="row-item" onClick={() => go("safra", c.id)}>
                    <span className="row-text">
                      <strong>{c.culture}</strong>
                      <small>
                        {fmtQty(c.quantity, c.unit)} • colheita {fmtDate(c.harvestDate)}
                      </small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="panel-text">Você ainda não tem safra ativa desta cultura. Cadastre um plantio para aumentar o encaixe.</p>
          )}
        </section>
        <aside className="detail-side">
          <h3>Ações</h3>
          <Button icon="check" onClick={() => { flip("interest"); toast(f.interest ? "Interesse removido." : "Interesse registrado (demonstração).", "info"); }}>
            {f.interest ? "Remover interesse" : "Tenho interesse"}
          </Button>
          <Button kind="secondary" icon="star" onClick={() => { flip("saved"); toast(f.saved ? "Oportunidade removida das salvas." : "Oportunidade salva.", "info"); }}>
            {f.saved ? "Remover das salvas" : "Salvar oportunidade"}
          </Button>
          <Button kind="secondary" icon="message" disabled={!!f.contact} onClick={() => { flip("contact"); toast("Contato solicitado. Seus dados só são compartilhados se você autorizar.", "info"); }}>
            {f.contact ? "Contato solicitado" : "Solicitar contato"}
          </Button>
          <p className="small-note">Seu contato nunca é exibido sem a sua autorização.</p>
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Chamadas públicas                                                    */
/* ------------------------------------------------------------------ */

export function CallsPage() {
  const { data, update, toast } = useApp();
  const [open, setOpen] = useState<string | null>(null);
  const call = publicCalls.find((c) => c.id === open);
  return (
    <>
      <PageHead title="Chamadas públicas" description="Programas de compra pública da agricultura familiar com inscrições abertas." />
      <div className="list-cards">
        {publicCalls.map((c) => {
          const saved = data.opp[c.id]?.saved;
          return (
            <article className="detail-card call-card" key={c.id}>
              <div className="card-head">
                <span className="crop-symbol">
                  <Icon name="file" />
                </span>
                <div>
                  <h3>{c.title}</h3>
                  <p>{c.organ}</p>
                </div>
                <Chip>{c.type}</Chip>
              </div>
              <div className="tag-row">
                <Chip icon="calendar">Inscrição até {fmtDate(c.deadline)}</Chip>
                {c.items.map((i) => (
                  <Chip key={i}>{i}</Chip>
                ))}
              </div>
              <div className="card-actions compact">
                <Button onClick={() => setOpen(c.id)}>Ver detalhes</Button>
                <Button kind="secondary" icon="star" onClick={() => { update((d) => ({ ...d, opp: { ...d.opp, [c.id]: { ...d.opp[c.id], saved: !saved } } })); toast(saved ? "Lembrete removido." : "Chamada salva na sua lista.", "info"); }}>
                  {saved ? "Remover lembrete" : "Salvar chamada"}
                </Button>
              </div>
            </article>
          );
        })}
      </div>
      <DemoNote>A inscrição acontece no site do órgão responsável. Aqui você apenas acompanha prazos e documentos.</DemoNote>
      {call && (
        <Modal title={call.title} close={() => setOpen(null)}>
          <p>{call.description}</p>
          <MetaGrid items={[["Órgão", call.organ], ["Prazo", fmtDate(call.deadline)], ["Tipo", call.type], ["Itens", call.items.join(", ")]]} />
          <h3 className="modal-sub">Documentos necessários</h3>
          <ul className="check-list">
            {call.documents.map((d) => (
              <li key={d}>
                <Icon name="check" size={18} /> {d}
              </li>
            ))}
          </ul>
          <div className="dialog-actions">
            <Button onClick={() => setOpen(null)}>Fechar</Button>
          </div>
        </Modal>
      )}
    </>
  );
}

