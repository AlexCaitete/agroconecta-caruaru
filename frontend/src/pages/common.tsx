import { useMemo, useState } from "react";
import { DEMO_TODAY, platformAlerts, routes } from "../data/seed";
import { fmtDate, fmtWhen, fmtNum, matches, uid } from "../lib/format";
import { useApp, useRole, useUiState } from "../state/store";
import { useShell } from "../state/shell";
import type { AccessPrefs, Page, PlatformAlert, ReadingState, Role } from "../types";
import { defaultAccessPrefs } from "../types";
import {
  AutoBadge,
  Button,
  Chip,
  ConfirmDialog,
  DemoNote,
  Empty,
  ErrorSummary,
  Field,
  FilterBar,
  Icon,
  Modal,
  Notice,
  NoResults,
  PageHead,
  Panel,
  StatusBadge,
  Success,
  Tabs,
  ToggleRow,
  DEMO_MESSAGE,
} from "../ui";

export const roleNames: Record<Role, string> = {
  produtor: "Produtor",
  comprador: "Comprador",
  ater: "Técnico ATER",
};

/* ------------------------------------------------------------------ */
/* Alertas (Produtor e Comprador) + lista compacta das notificações     */
/* ------------------------------------------------------------------ */

export function useRoleAlerts(): PlatformAlert[] {
  const role = useRole();
  return useMemo(() => platformAlerts.filter((a) => a.role === (role === "ater" ? "produtor" : role)), [role]);
}

export function AlertList({ compact = false, onNavigate }: { compact?: boolean; onNavigate?: () => void }) {
  const { data, update, toast } = useApp();
  const { go } = useShell();
  const alerts = useRoleAlerts();
  const shown = compact ? alerts.slice(0, 5) : alerts;
  const markRead = (id: string) =>
    update((d) => (d.readAlerts.includes(id) ? d : { ...d, readAlerts: [...d.readAlerts, id] }));
  return (
    <ul className={`alert-list ${compact ? "compact" : ""}`}>
      {shown.map((a) => {
        const read = data.readAlerts.includes(a.id);
        return (
          <li key={a.id} className={`alert-item ${read ? "read" : "unread"}`}>
            <span className={`alert-icon p-${a.priority}`}>
              <Icon name={a.priority === "Alta" ? "alert" : a.category === "Logística" ? "truck" : "bell"} />
            </span>
            <div className="alert-body">
              <div className="alert-meta">
                <AutoBadge text={a.priority} />
                <span>{a.category}</span>
                <span>{fmtWhen(a.time)}</span>
                <span>{read ? "Lido" : "Não lido"}</span>
              </div>
              <h3>{a.title}</h3>
              <p>{a.text}</p>
              <button
                type="button"
                className="text-link"
                onClick={() => {
                  markRead(a.id);
                  onNavigate?.();
                  go(a.actionPage, a.actionId);
                }}
              >
                {a.actionLabel} <Icon name="arrow" size={16} />
              </button>
            </div>
            {!compact && !read && (
              <div className="alert-side">
                <button
                  type="button"
                  className="text-link"
                  onClick={() => {
                    markRead(a.id);
                    toast("Alerta marcado como lido.", "info");
                  }}
                >
                  Marcar como lido
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function AlertsPage() {
  const { data, update, toast } = useApp();
  const alerts = useRoleAlerts();
  const [tab, setTab] = useUiState("alerts.tab", "todos");
  const [q, setQ] = useUiState("alerts.q", "");
  const unread = alerts.filter((a) => !data.readAlerts.includes(a.id));
  const list = alerts.filter(
    (a) => (tab === "todos" || !data.readAlerts.includes(a.id)) && matches(q, a.title, a.text, a.category),
  );
  return (
    <>
      <PageHead
        title="Alertas"
        description="Avisos importantes sobre clima, oportunidades, entregas e rotas."
        action={
          <Button
            kind="secondary"
            icon="check"
            disabled={!unread.length}
            onClick={() => {
              update((d) => ({ ...d, readAlerts: Array.from(new Set([...d.readAlerts, ...alerts.map((a) => a.id)])) }));
              toast("Todos os alertas foram marcados como lidos.");
            }}
          >
            Marcar todos como lidos
          </Button>
        }
      />
      <Tabs
        label="Filtrar alertas"
        value={tab}
        onChange={setTab}
        items={[
          { id: "todos", label: "Todos", count: alerts.length },
          { id: "nao-lidos", label: "Não lidos", count: unread.length },
        ]}
      />
      <FilterBar search={q} onSearch={setQ} placeholder="Buscar alerta" onClear={() => setQ("")} />
      {list.length ? (
        <AlertList />
      ) : (
        <Empty icon="bell" title="Nenhum alerta por aqui" text="Quando houver novidades, elas aparecerão nesta lista." />
      )}
      {list.length > 0 && list.length < alerts.length && (
        <p className="result-count">Há filtros ativos. Limpe a busca ou escolha “Todos” para ver os demais alertas.</p>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Logística (Produtor e Comprador)                                     */
/* ------------------------------------------------------------------ */

export function LogisticsPage() {
  const role = useRole();
  const { data, update, toast } = useApp();
  const [tab, setTab] = useUiState("log.tab", "rotas");
  const [origin, setOrigin] = useUiState("log.origin", "");
  const [dest, setDest] = useUiState("log.dest", "");
  const [date, setDate] = useUiState("log.date", "");
  const [cargo, setCargo] = useUiState("log.cargo", "");
  const [searched, setSearched] = useUiState("log.searched", false);
  const [modal, setModal] = useState<string | null>(null);
  const [reqCargo, setReqCargo] = useState("");
  const [reqDemand, setReqDemand] = useState("");
  const [reqError, setReqError] = useState("");

  const kg = Number(cargo.replace(",", ".")) || 0;
  const results = routes.filter(
    (r) =>
      matches(origin, r.origin) &&
      matches(dest, r.destination) &&
      (!date || r.date >= date) &&
      (!kg || r.freeKg >= kg),
  );
  const mine = data.routeRequests.filter((r) => r.role === role);
  const history = data.history.filter((h) => h.role === (role === "comprador" ? "comprador" : "produtor"));
  const demandOptions =
    role === "comprador"
      ? [{ value: "", label: "Sem demanda associada" }].concat(
          data.demands
            .filter((d) => d.status === "Ativa" || d.status === "Em negociação")
            .map((d) => ({ value: d.id, label: `${d.product} — ${fmtNum(d.quantity)} ${d.unit}` })),
        )
      : [];
  const route = routes.find((r) => r.id === modal);

  const submit = () => {
    if (!reqCargo.trim()) {
      setReqError("Informe a carga que deseja transportar. Exemplo: 300 kg de tomate.");
      return;
    }
    update((d) => ({
      ...d,
      routeRequests: [
        { id: uid("rq"), routeId: modal!, role, cargo: reqCargo.trim(), demandId: reqDemand || undefined, createdAt: DEMO_TODAY },
        ...d.routeRequests,
      ],
    }));
    toast("Participação solicitada. O responsável pela rota será avisado (demonstração).");
    setModal(null);
    setReqCargo("");
    setReqDemand("");
    setReqError("");
    setTab("solicitacoes");
  };

  return (
    <>
      <PageHead
        title={role === "comprador" ? "Logística do comprador" : "Logística compartilhada"}
        description="Divida o transporte com outras pessoas e reduza o custo da entrega."
      />
      <div className="saving-banner">
        <Icon name="truck" size={26} />
        <div>
          <strong>Economia estimada de até 38% no frete</strong>
          <span>Valor demonstrativo ao compartilhar uma rota com outros participantes.</span>
        </div>
      </div>
      <form
        className="route-search"
        aria-label="Buscar rotas"
        onSubmit={(e) => {
          e.preventDefault();
          setSearched(true);
          setTab("rotas");
        }}
      >
        <Field label="Origem" value={origin} onChange={setOrigin} placeholder="Ex.: Serrote dos Bois" />
        <Field label="Destino" value={dest} onChange={setDest} placeholder="Ex.: Centro, Caruaru" />
        <Field label="A partir de" type="date" value={date} onChange={setDate} />
        <Field label="Carga (kg)" value={cargo} onChange={setCargo} inputMode="numeric" placeholder="Ex.: 300" />
        <Button type="submit" icon="search">
          Buscar rotas
        </Button>
      </form>
      <Tabs
        label="Seções da logística"
        value={tab}
        onChange={setTab}
        items={[
          { id: "rotas", label: "Rotas disponíveis", count: results.length },
          { id: "solicitacoes", label: "Minhas solicitações", count: mine.length },
          { id: "historico", label: "Histórico", count: history.length },
        ]}
      />
      {tab === "rotas" &&
        (results.length ? (
          <div className="card-grid">
            {results.map((r) => {
              const requested = mine.some((m) => m.routeId === r.id);
              return (
                <article className="route-card" key={r.id}>
                  <div className="card-head">
                    <span className="crop-symbol">
                      <Icon name="truck" />
                    </span>
                    <div>
                      <h3>
                        {r.origin} → {r.destination}
                      </h3>
                      <p>
                        {fmtDate(r.date)} às {r.time}
                      </p>
                    </div>
                    {requested && <StatusBadge text="Solicitada" icon="clock" tone="warning" />}
                  </div>
                  <div className="tag-row">
                    <Chip icon="truck">{r.vehicle}</Chip>
                    <Chip>{fmtNum(r.freeKg)} kg livres</Chip>
                    <Chip icon="users">{r.group} participantes</Chip>
                  </div>
                  <div className="route-actions">
                    <Button
                      disabled={requested}
                      onClick={() => {
                        setModal(r.id);
                        setReqError("");
                      }}
                    >
                      {requested ? "Participação solicitada" : "Solicitar participação"}
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <NoResults
            onClear={() => {
              setOrigin("");
              setDest("");
              setDate("");
              setCargo("");
            }}
          />
        ))}
      {tab === "rotas" && searched && results.length > 0 && (
        <p className="result-count" role="status">
          {results.length} rota(s) encontrada(s) para a busca.
        </p>
      )}
      {tab === "solicitacoes" &&
        (mine.length ? (
          <div className="list-cards">
            {mine.map((m) => {
              const r = routes.find((x) => x.id === m.routeId);
              const demand = data.demands.find((d) => d.id === m.demandId);
              return (
                <article className="route-card" key={m.id}>
                  <div className="card-head">
                    <span className="crop-symbol">
                      <Icon name="truck" />
                    </span>
                    <div>
                      <h3>{r ? `${r.origin} → ${r.destination}` : "Rota"}</h3>
                      <p>
                        {r ? `${fmtDate(r.date)} às ${r.time}` : ""} • Carga: {m.cargo}
                      </p>
                    </div>
                    <StatusBadge text="Aguardando confirmação" icon="clock" tone="warning" />
                  </div>
                  {demand && <p>Associada à demanda: {demand.product}</p>}
                  <div className="route-actions">
                    <Button
                      kind="danger-outline"
                      icon="close"
                      onClick={() => {
                        update((d) => ({ ...d, routeRequests: d.routeRequests.filter((x) => x.id !== m.id) }));
                        toast("Solicitação cancelada.", "info");
                      }}
                    >
                      Cancelar solicitação
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <Empty
            icon="truck"
            title="Nenhuma solicitação ainda"
            text="Escolha uma rota disponível e solicite participação."
            action={<Button onClick={() => setTab("rotas")}>Ver rotas disponíveis</Button>}
          />
        ))}
      {tab === "historico" &&
        (history.length ? (
          <ul className="plain-list panel-like">
            {history.map((h) => (
              <li key={h.id} className="history-row">
                <span className="row-icon" aria-hidden="true">
                  <Icon name="check" size={18} />
                </span>
                <div className="row-text">
                  <strong>{h.place}</strong>
                  <small>
                    {fmtDate(h.date)} • {h.cargo}
                  </small>
                </div>
                <AutoBadge text={h.status} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty icon="clock" title="Sem histórico" text="Entregas concluídas aparecerão aqui." />
        ))}
      <DemoNote>As rotas e os valores são demonstrativos. Nenhum pagamento é feito pela plataforma.</DemoNote>

      {route && (
        <Modal title="Solicitar participação na rota" close={() => setModal(null)} initialFocusSelector="input">
          <p className="modal-lead">
            {route.origin} → {route.destination}, {fmtDate(route.date)} às {route.time}. Capacidade livre:{" "}
            {fmtNum(route.freeKg)} kg.
          </p>
          <div className="form-stack">
            <Field
              label="O que você vai transportar?"
              required
              value={reqCargo}
              onChange={(v) => {
                setReqCargo(v);
                setReqError("");
              }}
              error={reqError}
              example="300 kg de tomate cereja"
            />
            {role === "comprador" && (
              <Field label="Associar a uma demanda" as="select" value={reqDemand} onChange={setReqDemand} options={demandOptions} />
            )}
          </div>
          <div className="dialog-actions">
            <Button kind="secondary" onClick={() => setModal(null)}>
              Cancelar
            </Button>
            <Button onClick={submit}>Enviar solicitação</Button>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Perfil                                                               */
/* ------------------------------------------------------------------ */

export function ProfilePage() {
  const { profile, saveProfile, toast, session } = useApp();
  const role = useRole();
  const [form, setForm] = useState(profile);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (k: keyof typeof form) => (v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const save = () => {
    const e: Record<string, string> = {};
    if (!form.name.trim()) e.name = "Informe seu nome.";
    if (!/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/.test(form.phone.trim())) e.phone = "Informe o telefone com DDD. Exemplo: (81) 99999-0000.";
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    saveProfile(form);
    toast("Perfil atualizado.");
  };
  const orgLabel = role === "produtor" ? "Propriedade ou grupo" : role === "comprador" ? "Empresa ou instituição" : "Órgão ou instituição";
  return (
    <>
      <PageHead title="Meu perfil" description="Estes dados são demonstrativos e ficam salvos apenas neste aparelho." />
      <div className="form-layout">
        <section className="form-card">
          <div className="detail-top">
            <span className="avatar large" aria-hidden="true">
              <Icon name="user" size={32} />
            </span>
            <div>
              <h2>{form.name || "Seu nome"}</h2>
              <p>
                {roleNames[role]} • {session?.email}
              </p>
            </div>
          </div>
          <div className="form-grid">
            <Field label="Nome completo" required value={form.name} onChange={set("name")} error={errors.name} />
            <Field label="Telefone" required value={form.phone} onChange={set("phone")} error={errors.phone} inputMode="tel" />
            <Field label={orgLabel} value={form.organization} onChange={set("organization")} />
            <Field label="Comunidade ou região" value={form.community} onChange={set("community")} />
            <div className="full">
              <Field label="Sobre você" as="textarea" value={form.about} onChange={set("about")} rows={4} />
            </div>
          </div>
          <div className="form-actions">
            <span />
            <div>
              <Button kind="secondary" onClick={() => setForm(profile)}>
                Desfazer alterações
              </Button>
              <Button onClick={save}>Salvar perfil</Button>
            </div>
          </div>
        </section>
        <aside className="tip-card">
          <span>
            <Icon name="shield" />
          </span>
          <h3>Privacidade</h3>
          <p>Seu telefone só é mostrado a outras pessoas quando você autoriza o contato.</p>
        </aside>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Configurações                                                        */
/* ------------------------------------------------------------------ */

export function AccessToggle({
  icon,
  title,
  text,
  on,
  toggle,
}: {
  icon: string;
  title: string;
  text: string;
  on: boolean;
  toggle: () => void;
}) {
  return (
    <div className="access-toggle-row">
      <span className="access-icon">
        <Icon name={icon} />
      </span>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
        <small>{on ? "Ligado" : "Desligado"}</small>
      </div>
      <button
        type="button"
        className={`toggle ${on ? "on" : ""}`}
        onClick={toggle}
        role="switch"
        aria-checked={on}
        aria-label={title}
      >
        <i />
      </button>
    </div>
  );
}

export function SettingsPage() {
  const { data, update, prefs, updatePrefs, resetDemo, toast, session, changePassword } = useApp();
  const role = useRole();
  const [confirmReset, setConfirmReset] = useState(false);
  const [pwd, setPwd] = useState(false);
  const [np, setNp] = useState("");
  const [np2, setNp2] = useState("");
  const [pwdErr, setPwdErr] = useState<string[]>([]);
  const flip = (k: string) => update((d) => ({ ...d, notify: { ...d.notify, [k]: !d.notify[k] } }));
  const savePwd = () => {
    const e: string[] = [];
    if (np.length < 8) e.push("A nova senha precisa ter pelo menos 8 caracteres.");
    if (np !== np2) e.push("A confirmação precisa ser igual à nova senha.");
    setPwdErr(e);
    if (e.length) return;
    if (session) changePassword(session.email, np);
    toast("Senha alterada neste aparelho (demonstração).");
    setPwd(false);
    setNp("");
    setNp2("");
  };
  return (
    <>
      <PageHead title="Configurações" description="Ajuste a plataforma ao seu jeito de usar." />
      <div className="settings-layout">
        <nav aria-label="Seções de configurações">
          <a href="#notif">Notificações</a>
          <a href="#access">Acessibilidade</a>
          <a href="#sync">Sincronização</a>
          <a href="#security">Segurança</a>
          <a href="#demo">Dados de demonstração</a>
        </nav>
        <div>
          <Panel title="Notificações" id="notif">
            <ToggleRow title="Alertas de clima" text="Avisos de chuva, seca e condição para manejo" on={!!data.notify.clima} onToggle={() => flip("clima")} />
            <ToggleRow title="Novas oportunidades" text="Demandas compatíveis com o seu perfil" on={!!data.notify.oportunidades} onToggle={() => flip("oportunidades")} />
            <ToggleRow title="Novidades por e-mail" text="Resumo semanal da AgroConecta" on={!!data.notify.email} onToggle={() => flip("email")} />
          </Panel>
          <Panel title="Acessibilidade" id="access">
            <AccessToggle icon="user" title="Textos maiores" text="Aumenta todo o conteúdo para 200%." on={prefs.textScale === "large"} toggle={() => updatePrefs({ textScale: prefs.textScale === "large" ? "default" : "large" })} />
            <AccessToggle icon="eye" title="Contraste reforçado" text="Usa fundo escuro e controles destacados." on={prefs.contrast} toggle={() => updatePrefs({ contrast: !prefs.contrast })} />
            <AccessToggle icon="home" title="Interface simplificada" text="Usa cards maiores, frases curtas e navegação guiada." on={prefs.simple} toggle={() => updatePrefs({ simple: !prefs.simple })} />
          </Panel>
          <Panel title="Sincronização" id="sync">
            <ToggleRow title="Sincronização automática" text="Envia dados quando a internet estiver disponível" on={!!data.notify.sync} onToggle={() => flip("sync")} />
            <p className="sync-info">
              <Icon name="check" /> Dados salvos neste aparelho. Não há servidor neste protótipo.
            </p>
          </Panel>
          <Panel title="Conta e segurança" id="security">
            <div className="account-type-row">
              <div>
                <small>Tipo de conta</small>
                <strong>{roleNames[role]}</strong>
                <p>Definido durante o cadastro e não pode ser alterado.</p>
              </div>
              <Icon name="shield" />
            </div>
            <button type="button" className="settings-link" onClick={() => { setPwdErr([]); setPwd(true); }}>
              Alterar senha <Icon name="arrow" />
            </button>
            <button type="button" className="settings-link" onClick={() => toast(DEMO_MESSAGE, "info")}>
              Baixar meus dados <Icon name="arrow" />
            </button>
            <button type="button" className="settings-link danger-link" onClick={() => toast(DEMO_MESSAGE, "info")}>
              Desativar minha conta <Icon name="arrow" />
            </button>
          </Panel>
          <Panel title="Dados de demonstração" id="demo">
            <p className="panel-text">
              Plantios, demandas, alertas, interesses, rotas e filtros criados por você ficam salvos neste aparelho.
              Você pode voltar ao conteúdo original a qualquer momento.
            </p>
            <Button kind="danger-outline" icon="refresh" onClick={() => setConfirmReset(true)}>
              Restaurar dados de demonstração
            </Button>
          </Panel>
        </div>
      </div>
      {confirmReset && (
        <ConfirmDialog
          danger
          title="Restaurar dados de demonstração?"
          text="Tudo o que você criou ou alterou (plantios, demandas, alertas, visitas, interesses e filtros) será substituído pelos dados originais. Suas preferências de acessibilidade são mantidas."
          confirmLabel="Restaurar dados"
          onCancel={() => setConfirmReset(false)}
          onConfirm={() => {
            resetDemo();
            setConfirmReset(false);
            toast("Dados de demonstração restaurados.");
          }}
        />
      )}
      {pwd && (
        <Modal title="Alterar senha" close={() => setPwd(false)} size="sm" initialFocusSelector="input">
          <ErrorSummary errors={pwdErr} />
          <div className="form-stack">
            <Field label="Nova senha" type="password" required value={np} onChange={setNp} help="Use pelo menos 8 caracteres." autoComplete="new-password" />
            <Field label="Confirmar nova senha" type="password" required value={np2} onChange={setNp2} autoComplete="new-password" />
          </div>
          <div className="dialog-actions">
            <Button kind="secondary" onClick={() => setPwd(false)}>
              Cancelar
            </Button>
            <Button onClick={savePwd}>Salvar senha</Button>
          </div>
        </Modal>
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Privacidade e LGPD                                                   */
/* ------------------------------------------------------------------ */

export function PrivacyPage() {
  const { data, update, toast } = useApp();
  const [modal, setModal] = useState(false);
  const flip = (k: string) => update((d) => ({ ...d, notify: { ...d.notify, [k]: d.notify[k] === undefined ? false : !d.notify[k] } }));
  const on = (k: string) => data.notify[k] !== false;
  return (
    <>
      <PageHead title="Privacidade e LGPD" description="Você decide como seus dados são usados." />
      <div className="privacy-hero">
        <Icon name="shield" size={34} />
        <div>
          <h2>Seus dados pertencem a você</h2>
          <p>
            Usamos apenas as informações necessárias para conectar oportunidades e gerar inteligência regional de forma protegida.
          </p>
        </div>
      </div>
      <div className="settings-layout">
        <nav aria-label="Seções de privacidade">
          <a href="#consent">Consentimentos</a>
          <a href="#rights">Seus direitos</a>
          <a href="#delete">Excluir dados</a>
        </nav>
        <div>
          <Panel title="Consentimentos" id="consent">
            <ToggleRow title="Uso de dados produtivos" text="Para recomendar oportunidades e prever oferta regional" on={on("lgpd-prod")} onToggle={() => flip("lgpd-prod")} />
            <ToggleRow title="Comunicações da plataforma" text="Para enviar alertas e informações de interesse" on={on("lgpd-com")} onToggle={() => flip("lgpd-com")} />
            <ToggleRow title="Dados anonimizados para indicadores" text="Nunca identificam você ou sua propriedade" on={on("lgpd-anon")} onToggle={() => flip("lgpd-anon")} />
          </Panel>
          <Panel title="Seus direitos" id="rights">
            {["Baixar uma cópia dos meus dados", "Solicitar correção dos dados", "Revogar consentimentos"].map((t) => (
              <button type="button" className="settings-link" key={t} onClick={() => toast(DEMO_MESSAGE, "info")}>
                {t} <Icon name="arrow" />
              </button>
            ))}
          </Panel>
          <Panel title="Exclusão ou anonimização" id="delete">
            <p className="panel-text">
              Você pode solicitar a exclusão dos dados pessoais. Alguns registros poderão ser anonimizados para atender obrigações legais.
            </p>
            <Button kind="danger" onClick={() => setModal(true)}>
              Solicitar exclusão
            </Button>
          </Panel>
        </div>
      </div>
      {modal && (
        <ConfirmDialog
          danger
          title="Solicitar exclusão dos dados?"
          text="Esta ação pode impedir seu acesso à plataforma. A equipe analisaria a solicitação antes de concluir. Neste protótipo, nenhuma solicitação real é enviada."
          confirmLabel="Confirmar solicitação"
          onCancel={() => setModal(false)}
          onConfirm={() => {
            setModal(false);
            toast("Solicitação registrada apenas para demonstração.", "info");
          }}
        />
      )}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Acessibilidade: painel (Aa) e páginas de recursos                    */
/* ------------------------------------------------------------------ */

export function AccessibilityPanel({
  prefs,
  updatePrefs,
  reading,
  startReading,
  pauseReading,
  resumeReading,
  stopReading,
  goResources,
}: {
  prefs: AccessPrefs;
  updatePrefs: (n: Partial<AccessPrefs>) => void;
  reading: ReadingState;
  startReading: () => void;
  pauseReading: () => void;
  resumeReading: () => void;
  stopReading: () => void;
  goResources: () => void;
}) {
  return (
    <div className="access-settings">
      <p>Escolha os recursos que deixam a plataforma mais confortável para você. Suas escolhas ficam salvas e valem em todas as telas.</p>
      <div className="access-control">
        <span className="access-icon">
          <span aria-hidden="true">Aa</span>
        </span>
        <div className="access-control-copy">
          <strong>Tamanho do texto</strong>
          <p>Reduza, restaure ou amplie para 200%.</p>
        </div>
        <div className="text-size-controls" role="group" aria-label="Tamanho do texto">
          {(
            [
              ["small", "A−", "Diminuir texto"],
              ["default", "A", "Tamanho padrão"],
              ["large", "A+", "Aumentar texto para 200 por cento"],
            ] as const
          ).map(([v, t, label]) => (
            <button
              type="button"
              key={v}
              className={prefs.textScale === v ? "active" : ""}
              aria-pressed={prefs.textScale === v}
              aria-label={label}
              onClick={() => updatePrefs({ textScale: v })}
            >
              {t}
            </button>
          ))}
        </div>
      </div>
      <AccessToggle icon="eye" title="Contraste reforçado" text="Fundo escuro, texto branco e controles destacados." on={prefs.contrast} toggle={() => updatePrefs({ contrast: !prefs.contrast })} />
      <AccessToggle icon="home" title="Interface simplificada" text="Exibe cards maiores, frases curtas e ações guiadas." on={prefs.simple} toggle={() => updatePrefs({ simple: !prefs.simple })} />
      <AccessToggle icon="pause" title="Reduzir animações" text="Remove transições e movimentos não essenciais." on={prefs.reducedMotion} toggle={() => updatePrefs({ reducedMotion: !prefs.reducedMotion })} />
      <AccessToggle icon="link" title="Destacar links" text="Sublinha links e aumenta a identificação visual." on={prefs.highlightLinks} toggle={() => updatePrefs({ highlightLinks: !prefs.highlightLinks })} />
      <div className="audio-box">
        <div className="audio-box-head">
          <Icon name="speaker" />
          <div>
            <strong>Ouvir esta página</strong>
            <p>A leitura nunca começa automaticamente.</p>
          </div>
        </div>
        <div className="audio-box-actions">
          <Button onClick={reading === "idle" ? startReading : reading === "playing" ? pauseReading : resumeReading}>
            {reading === "idle" ? "Ouvir" : reading === "playing" ? "Pausar" : "Continuar"}
          </Button>
          {reading !== "idle" && (
            <Button kind="secondary" icon="stop" onClick={stopReading}>
              Encerrar
            </Button>
          )}
        </div>
        <div className="speed-control" role="group" aria-label="Velocidade da leitura">
          <span>Velocidade da leitura</span>
          {[0.75, 1, 1.25, 1.5].map((s) => (
            <button type="button" key={s} className={prefs.speed === s ? "active" : ""} aria-pressed={prefs.speed === s} onClick={() => updatePrefs({ speed: s })}>
              {String(s).replace(".", ",")}x
            </button>
          ))}
        </div>
      </div>
      <Button kind="secondary" icon="back" onClick={() => updatePrefs(defaultAccessPrefs)}>
        Restaurar configurações padrão
      </Button>
      <button type="button" className="text-link" onClick={goResources}>
        Ver todos os recursos de acessibilidade <Icon name="arrow" size={16} />
      </button>
    </div>
  );
}

export function AccessibilityResourcesPage() {
  const { go } = useShell();
  const demos: [string, string, string, Page][] = [
    ["keyboard", "Navegação por teclado", "Veja foco visível e instruções de navegação.", "teclado"],
    ["alert", "Formulário com erros", "Confira mensagens que explicam o problema e como corrigir.", "formulario-erros"],
    ["wifi", "Modo offline", "Continue trabalhando mesmo quando a conexão cair.", "offline"],
    ["chart", "Gráficos acessíveis", "Abra a Visão geral do ATER ou a página Oferta e demanda.", "dashboard"],
  ];
  return (
    <>
      <PageHead
        eyebrow="WCAG 2.2 AA e eMAG"
        title="Recursos de acessibilidade"
        description="A versão padrão já funciona com teclado, leitores de tela e ampliação."
      />
      <section className="access-intro">
        <div>
          <Icon name="shield" size={32} />
          <h2>Acesso para todas as pessoas</h2>
          <p>Os recursos adicionais ajudam a personalizar a experiência, mas não substituem a acessibilidade presente em todas as páginas.</p>
        </div>
        <div className="keyboard-instructions">
          <strong>Atalhos principais</strong>
          <span>
            <kbd>Tab</kbd> avançar
          </span>
          <span>
            <kbd>Shift</kbd> + <kbd>Tab</kbd> voltar
          </span>
          <span>
            <kbd>Enter</kbd> ou <kbd>Espaço</kbd> ativar
          </span>
          <span>
            <kbd>Esc</kbd> fechar janelas
          </span>
        </div>
      </section>
      <div className="access-demo-grid">
        {demos.map(([icon, title, text, target]) => (
          <article key={title}>
            <span className="access-icon">
              <Icon name={icon} size={28} />
            </span>
            <h2>{title}</h2>
            <p>{text}</p>
            <Button kind="secondary" onClick={() => go(target)}>
              Abrir demonstração
            </Button>
          </article>
        ))}
      </div>
      <Panel title="Status identificados por ícone, texto e cor">
        <div className="status-showcase">
          <StatusBadge text="Ativa" icon="check" tone="success" />
          <StatusBadge text="Prazo próximo" icon="calendar" tone="warning" />
          <StatusBadge text="Concluída" icon="check" tone="info" />
          <StatusBadge text="Cancelada" icon="close" tone="danger" />
          <StatusBadge text="Alta prioridade" icon="alert" tone="danger" />
          <StatusBadge text="Oportunidade" icon="chart" tone="success" />
          <StatusBadge text="Sem internet" icon="wifi" tone="warning" />
          <StatusBadge text="Sincronização pendente" icon="wifi" tone="info" />
        </div>
      </Panel>
      <Panel title="Notas de implementação">
        <ul className="check-list">
          {[
            "A logo mantém o texto alternativo “AgroConecta Caruaru” e não foi alterada.",
            "Imagens informativas possuem descrição; imagens decorativas usam alt vazio.",
            "Gráficos incluem descrição, valores, resumo e tabela equivalente.",
            "O idioma da página está definido como português do Brasil.",
            "Os títulos seguem ordem lógica e a estrutura usa HTML semântico.",
            "Compatível para testes com NVDA, JAWS, TalkBack e VoiceOver.",
          ].map((t) => (
            <li key={t}>
              <Icon name="check" size={18} /> {t}
            </li>
          ))}
        </ul>
      </Panel>
      <section className="vlibras-card">
        <Icon name="users" size={28} />
        <div>
          <h2>Conteúdo em Libras</h2>
          <p>A integração futura com VLibras complementará os demais recursos, sem ser a única solução de acessibilidade.</p>
        </div>
        <DemoLibras />
      </section>
    </>
  );
}

function DemoLibras() {
  const { toast } = useApp();
  return (
    <Button kind="secondary" onClick={() => toast(DEMO_MESSAGE, "info")}>
      Conhecer opção em Libras
    </Button>
  );
}

export function KeyboardDemoPage() {
  const [message, setMessage] = useState("Use Tab para iniciar a demonstração.");
  return (
    <>
      <PageHead eyebrow="Demonstração" title="Navegação por teclado" description="A ordem de foco acompanha a leitura visual, do topo para baixo e da esquerda para a direita." />
      <div className="keyboard-demo">
        <div className="keyboard-guide" role="note">
          <Icon name="keyboard" />
          <p>
            <strong>Tab</strong> para avançar, <strong>Shift + Tab</strong> para voltar, <strong>Enter ou Espaço</strong> para ativar e <strong>Esc</strong> para fechar janelas.
          </p>
        </div>
        <div className="focus-demo-row">
          <Button kind="secondary" icon="menu" onClick={() => setMessage("Menu ativado.")}>
            Menu principal
          </Button>
          <Button kind="secondary" icon="search" onClick={() => setMessage("Filtro ativado.")}>
            Filtrar safras
          </Button>
          <a className="text-link" href="#resultado-foco" onClick={() => setMessage("Link ativado.")}>
            Ver oportunidades
          </a>
          <label className="inline-select">
            Cultura
            <select onChange={() => setMessage("Cultura selecionada.")}>
              <option>Tomate</option>
              <option>Milho</option>
            </select>
          </label>
        </div>
        <p id="resultado-foco" className="focus-result" aria-live="polite">
          {message}
        </p>
      </div>
    </>
  );
}

export function ErrorFormDemoPage() {
  const [quantity, setQuantity] = useState("0");
  const [date, setDate] = useState("2024-01-01");
  const [submitted, setSubmitted] = useState(false);
  const qErr = !(Number(quantity) > 0) ? "Quantidade obrigatória. Digite um número maior que zero. Exemplo: 3 toneladas." : "";
  const dErr = date <= DEMO_TODAY ? "Data inválida. Escolha uma data posterior a hoje." : "";
  const errors = [qErr && "Quantidade: digite um número maior que zero.", dErr && "Data prevista: informe uma data válida."].filter(Boolean) as string[];
  return (
    <>
      <PageHead eyebrow="Exemplo acessível" title="Cadastrar quantidade da colheita" description="Os dados preenchidos permanecem no formulário quando há um erro." />
      <section className="form-card narrow">
        {submitted && <ErrorSummary errors={errors} />}
        {submitted && !errors.length && <Notice tone="success" icon="check">Tudo certo! Seus dados estão válidos.</Notice>}
        <div className="form-stack">
          <Field label="Cultura" required value="Tomate cereja" readOnly success="Informação válida." help="Campo preenchido corretamente." />
          <Field label="Quantidade" required value={quantity} onChange={setQuantity} inputMode="numeric" help="Digite apenas números." example="3 toneladas" error={submitted ? qErr : ""} />
          <Field label="Data prevista da colheita" required type="date" value={date} onChange={setDate} error={submitted ? dErr : ""} />
          <Field label="Código de referência" value="Gerado automaticamente" disabled help="Exemplo de campo desabilitado." />
        </div>
        <div className="form-actions">
          <span />
          <Button onClick={() => setSubmitted(true)}>{submitted && errors.length ? "Corrigir e continuar" : "Validar dados"}</Button>
        </div>
      </section>
    </>
  );
}

export function OfflineDemoPage() {
  const { go } = useShell();
  const { toast } = useApp();
  const states: [string, string, string, "success" | "warning" | "danger" | "info"][] = [
    ["wifi", "Conectado e sincronizado", "Todos os dados estão atualizados.", "success"],
    ["wifi", "Sem internet", "Você ainda pode cadastrar seu plantio.", "warning"],
    ["file", "Dados salvos neste aparelho", "Nada será perdido.", "info"],
    ["calendar", "Envio pendente", "Os dados serão enviados quando a internet voltar.", "warning"],
    ["wifi", "Sincronizando", "Enviando as alterações salvas.", "info"],
    ["check", "Dados enviados com sucesso", "A plataforma está atualizada.", "success"],
    ["alert", "Não foi possível sincronizar", "Verifique a conexão e tente novamente.", "danger"],
  ];
  return (
    <>
      <PageHead
        eyebrow="Trabalho no campo"
        title="Modo offline e sincronização"
        description="Continue o cadastro mesmo em locais com conexão instável."
        action={<Button onClick={() => go("plantio")}>Continuar cadastro do plantio</Button>}
      />
      <div className="offline-hero">
        <Icon name="wifi" size={38} />
        <div>
          <StatusBadge text="Sem internet" icon="wifi" tone="warning" />
          <h2>Seu trabalho pode continuar</h2>
          <p>Preencha os dados normalmente. Eles ficam salvos neste aparelho e seriam enviados quando a conexão voltasse.</p>
        </div>
      </div>
      <div className="sync-state-grid">
        {states.map(([icon, title, text, tone]) => (
          <article className={`sync-card ${tone}`} key={title}>
            <Icon name={icon} />
            <div>
              <strong>{title}</strong>
              <p>{text}</p>
            </div>
            {tone === "danger" && (
              <Button kind="secondary" onClick={() => toast(DEMO_MESSAGE, "info")}>
                Tentar novamente
              </Button>
            )}
          </article>
        ))}
      </div>
      <DemoNote>Estados demonstrativos: este protótipo não se comunica com servidor.</DemoNote>
    </>
  );
}
