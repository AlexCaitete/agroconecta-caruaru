import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { platformAlerts } from "../data/seed";
import { initials } from "../lib/format";
import { useApp } from "../state/store";
import { ShellContext } from "../state/shell";
import type { Go, Page, ReadingState, Role } from "../types";
import { Button, Drawer, Icon, Logo } from "../ui";
import { AccessibilityPanel, AccessibilityResourcesPage, AlertList, AlertsPage, ErrorFormDemoPage, KeyboardDemoPage, LogisticsPage, OfflineDemoPage, PrivacyPage, ProfilePage, SettingsPage, roleNames } from "./common";
import { AterDashboard, CommunitiesPage, IssueAlertPage, ProductionPage, RegionalAlertsPage, ReportsPage, SupplyDemandPage, TrackedDetailPage, TrackedPage, VisitPage } from "./ater";
import { BuyerDashboard, DemandDetailPage, DemandFormPage, DemandsPage, FutureCropsPage, NegotiationsPage, ProducerProfilePage, ProducersPage } from "./comprador";
import { CallsPage, CropDetailPage, CropsPage, OpportunitiesPage, OpportunityDetailPage, PlantingPage, ProducerDashboard } from "./produtor";

type MenuItem = { page: Page; label: string; icon: string };

const menus: Record<Role, MenuItem[]> = {
  produtor: [
    { page: "dashboard", label: "Visão geral", icon: "home" },
    { page: "safras", label: "Minhas safras", icon: "leaf" },
    { page: "plantio", label: "Cadastrar plantio", icon: "plus" },
    { page: "oportunidades", label: "Oportunidades", icon: "search" },
    { page: "chamadas", label: "Chamadas públicas", icon: "file" },
    { page: "logistica", label: "Logística compartilhada", icon: "truck" },
    { page: "alertas", label: "Alertas", icon: "bell" },
  ],
  comprador: [
    { page: "dashboard", label: "Visão geral", icon: "home" },
    { page: "demandas", label: "Minhas demandas", icon: "file" },
    { page: "demanda-nova", label: "Publicar demanda", icon: "plus" },
    { page: "produtores", label: "Produtores compatíveis", icon: "users" },
    { page: "futuras", label: "Safras futuras", icon: "calendar" },
    { page: "negociacoes", label: "Negociações", icon: "message" },
    { page: "logistica", label: "Logística", icon: "truck" },
    { page: "alertas", label: "Alertas", icon: "bell" },
  ],
  ater: [
    { page: "dashboard", label: "Visão geral", icon: "home" },
    { page: "acompanhados", label: "Produtores acompanhados", icon: "users" },
    { page: "safras-producao", label: "Safras e produção", icon: "leaf" },
    { page: "oferta-demanda", label: "Oferta e demanda", icon: "chart" },
    { page: "regionais", label: "Alertas regionais", icon: "alert" },
    { page: "emitir", label: "Emitir alerta", icon: "plus" },
    { page: "relatorios", label: "Relatórios e dados", icon: "file" },
    { page: "comunidades", label: "Comunidades", icon: "home" },
  ],
};

/** Páginas "filhas" destacam o item de menu do pai. */
const parentOf: Partial<Record<Page, Page>> = {
  safra: "safras",
  oportunidade: "oportunidades",
  demanda: "demandas",
  produtor: "produtores",
  acompanhado: "acompanhados",
  visita: "acompanhados",
};

const titles: Record<Page, string> = {
  dashboard: "Visão geral",
  alertas: "Alertas",
  logistica: "Logística",
  perfil: "Meu perfil",
  configuracoes: "Configurações",
  privacidade: "Privacidade e LGPD",
  acessibilidade: "Acessibilidade",
  teclado: "Navegação por teclado",
  "formulario-erros": "Formulário com erros",
  offline: "Modo offline",
  safras: "Minhas safras",
  safra: "Detalhe da safra",
  plantio: "Cadastrar plantio",
  oportunidades: "Oportunidades",
  oportunidade: "Detalhe da oportunidade",
  chamadas: "Chamadas públicas",
  demandas: "Minhas demandas",
  demanda: "Detalhe da demanda",
  "demanda-nova": "Publicar demanda",
  produtores: "Produtores compatíveis",
  produtor: "Perfil do produtor",
  futuras: "Safras futuras",
  negociacoes: "Negociações",
  acompanhados: "Produtores acompanhados",
  acompanhado: "Acompanhamento",
  visita: "Registrar visita",
  "safras-producao": "Safras e produção",
  "oferta-demanda": "Oferta e demanda",
  regionais: "Alertas regionais",
  emitir: "Emitir alerta",
  relatorios: "Relatórios e dados",
  comunidades: "Comunidades",
};

const allowed: Record<Role, Page[]> = {
  produtor: ["safras", "safra", "plantio", "oportunidades", "oportunidade", "chamadas", "logistica", "alertas"],
  comprador: ["demandas", "demanda", "demanda-nova", "produtores", "produtor", "futuras", "negociacoes", "logistica", "alertas"],
  ater: ["acompanhados", "acompanhado", "visita", "safras-producao", "oferta-demanda", "regionais", "emitir", "relatorios", "comunidades"],
};
const commonPages: Page[] = ["dashboard", "perfil", "configuracoes", "privacidade", "acessibilidade", "teclado", "formulario-erros", "offline"];

function renderPage(role: Role, page: Page): ReactNode {
  if (!commonPages.includes(page) && !allowed[role].includes(page)) return page === "dashboard" ? null : renderPage(role, "dashboard");
  switch (page) {
    case "dashboard":
      return role === "produtor" ? <ProducerDashboard /> : role === "comprador" ? <BuyerDashboard /> : <AterDashboard />;
    case "perfil": return <ProfilePage />;
    case "configuracoes": return <SettingsPage />;
    case "privacidade": return <PrivacyPage />;
    case "acessibilidade": return <AccessibilityResourcesPage />;
    case "teclado": return <KeyboardDemoPage />;
    case "formulario-erros": return <ErrorFormDemoPage />;
    case "offline": return <OfflineDemoPage />;
    case "alertas": return <AlertsPage />;
    case "logistica": return <LogisticsPage />;
    case "safras": return <CropsPage />;
    case "safra": return <CropDetailPage />;
    case "plantio": return <PlantingPage />;
    case "oportunidades": return <OpportunitiesPage />;
    case "oportunidade": return <OpportunityDetailPage />;
    case "chamadas": return <CallsPage />;
    case "demandas": return <DemandsPage />;
    case "demanda": return <DemandDetailPage />;
    case "demanda-nova": return <DemandFormPage />;
    case "produtores": return <ProducersPage />;
    case "produtor": return <ProducerProfilePage />;
    case "futuras": return <FutureCropsPage />;
    case "negociacoes": return <NegotiationsPage />;
    case "acompanhados": return <TrackedPage />;
    case "acompanhado": return <TrackedDetailPage />;
    case "visita": return <VisitPage />;
    case "safras-producao": return <ProductionPage />;
    case "oferta-demanda": return <SupplyDemandPage />;
    case "regionais": return <RegionalAlertsPage />;
    case "emitir": return <IssueAlertPage />;
    case "relatorios": return <ReportsPage />;
    case "comunidades": return <CommunitiesPage />;
  }
}

function AudioControls({ reading, text, speed, setSpeed, pause, resume, stop }: { reading: ReadingState; text: string; speed: number; setSpeed: (n: number) => void; pause: () => void; resume: () => void; stop: () => void }) {
  return (
    <section className="floating-audio" aria-label="Controle de leitura por áudio">
      <div className="reading-now" aria-live="polite">
        <span>{reading === "playing" ? "Narrando agora" : "Leitura pausada"}</span>
        <strong>{text}</strong>
      </div>
      <div className="audio-buttons">
        <button type="button" className="audio-primary" onClick={reading === "playing" ? pause : resume} aria-label={reading === "playing" ? "Pausar leitura" : "Continuar leitura"}>
          <Icon name={reading === "playing" ? "pause" : "play"} />
        </button>
        <button type="button" onClick={stop} aria-label="Encerrar leitura">
          <Icon name="stop" />
        </button>
      </div>
      <label>
        Velocidade
        <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
          <option value={0.75}>0,75x</option>
          <option value={1}>1x</option>
          <option value={1.25}>1,25x</option>
          <option value={1.5}>1,5x</option>
        </select>
      </label>
    </section>
  );
}

type SyncState = "online" | "offline" | "saved" | "pending" | "syncing" | "success" | "error";
const syncStates: SyncState[] = ["online", "offline", "saved", "pending", "syncing", "success", "error"];
const syncLabels: Record<SyncState, string> = {
  online: "Conectado e sincronizado",
  offline: "Sem internet",
  saved: "Dados salvos neste aparelho",
  pending: "Envio pendente",
  syncing: "Sincronizando",
  success: "Dados enviados com sucesso",
  error: "Não foi possível sincronizar",
};

export function Shell({ role }: { role: Role }) {
  const { session, signOut, prefs, updatePrefs, data, profile } = useApp();
  const [route, setRoute] = useState<{ page: Page; id?: string }>({ page: "dashboard" });
  const [side, setSide] = useState(false);
  const [bell, setBell] = useState(false);
  const [access, setAccess] = useState(false);
  const [menu, setMenu] = useState(false);
  const [reading, setReading] = useState<ReadingState>("idle");
  const [readText, setReadText] = useState("");
  const [sync, setSync] = useState<SyncState>("online");
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
  }, [route.page, route.id]);
  useEffect(() => () => window.speechSynthesis?.cancel(), []);

  const go: Go = (page, id) => {
    stopReading();
    setRoute({ page, id });
    setSide(false);
    setMenu(false);
  };
  const startReading = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const main = mainRef.current;
    const text = (main?.innerText ?? "").replace(/\s+/g, " ").trim().slice(0, 1400) || "Página sem conteúdo para leitura.";
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "pt-BR";
    u.rate = prefs.speed;
    u.onend = () => setReading("idle");
    setReadText(main?.querySelector("h1")?.textContent ?? "Página atual");
    setReading("playing");
    window.speechSynthesis.speak(u);
  };
  function stopReading() {
    window.speechSynthesis?.cancel();
    setReading("idle");
  }
  const pauseReading = () => {
    window.speechSynthesis?.pause();
    setReading("paused");
  };
  const resumeReading = () => {
    window.speechSynthesis?.resume();
    setReading("playing");
  };

  const unread =
    role === "ater"
      ? data.regionalAlerts.filter((a) => a.status === "Novo").length
      : platformAlerts.filter((a) => a.role === role && !data.readAlerts.includes(a.id)).length;
  const items = menus[role];
  const activePage = parentOf[route.page] ?? route.page;
  const alertsPage: Page = role === "ater" ? "regionais" : "alertas";

  return (
    <ShellContext.Provider value={{ page: route.page, id: route.id, go, startReading }}>
      <div className="app-shell">
        <a className="skip-link" href="#conteudo-principal">
          Pular para o conteúdo principal
        </a>
        <aside className={`sidebar ${side ? "open" : ""}`} aria-label="Menu lateral">
          <div className="side-top">
            <Logo light onClick={() => go("dashboard")} />
            <button type="button" className="side-close" onClick={() => setSide(false)} aria-label="Fechar navegação">
              <Icon name="close" />
            </button>
          </div>
          <div className="role-label">Área do {roleNames[role]}</div>
          <nav aria-label="Navegação principal">
            {items.map((it) => (
              <button type="button" key={it.page} className={activePage === it.page ? "active" : ""} aria-current={activePage === it.page ? "page" : undefined} onClick={() => go(it.page)}>
                <Icon name={it.icon} />
                <span>{it.label}</span>
                {it.page === alertsPage && unread > 0 && <b aria-label={`${unread} não lidos`}>{unread}</b>}
              </button>
            ))}
          </nav>
          <div className="side-bottom">
            <button type="button" onClick={() => go("perfil")} className={route.page === "perfil" ? "active" : ""}>
              <Icon name="user" />
              <span>Meu perfil</span>
            </button>
            <button type="button" onClick={() => go("acessibilidade")} className={route.page === "acessibilidade" ? "active" : ""}>
              <span aria-hidden="true">Aa</span>
              <span>Acessibilidade</span>
            </button>
            <button type="button" onClick={() => go("configuracoes")} className={route.page === "configuracoes" ? "active" : ""}>
              <Icon name="gear" />
              <span>Configurações</span>
            </button>
            <button type="button" onClick={() => go("privacidade")} className={route.page === "privacidade" ? "active" : ""}>
              <Icon name="shield" />
              <span>Privacidade e LGPD</span>
            </button>
            <button type="button" onClick={signOut}>
              <Icon name="back" />
              <span>Sair</span>
            </button>
          </div>
        </aside>
        {side && <div className="side-scrim" onClick={() => setSide(false)} aria-hidden="true" />}
        <div className="app-main">
          <header className="app-header">
            <div className="header-left">
              <button type="button" className="menu-trigger" onClick={() => setSide(true)} aria-label="Abrir navegação">
                <Icon name="menu" />
              </button>
              <p className="header-title">{titles[route.page]}</p>
              <button type="button" className={`sync-state ${sync}`} onClick={() => setSync(syncStates[(syncStates.indexOf(sync) + 1) % syncStates.length])} aria-label={`Estado da conexão: ${syncLabels[sync]}. Ative para ver o próximo estado demonstrativo.`}>
                <span aria-hidden="true" />
                <span className="sync-text">{syncLabels[sync]}</span>
              </button>
            </div>
            <div className="header-actions">
              <button type="button" className="listen-button" onClick={reading === "playing" ? pauseReading : reading === "paused" ? resumeReading : startReading} aria-label={reading === "playing" ? "Pausar leitura da página" : "Ouvir esta página"}>
                <Icon name={reading === "playing" ? "pause" : "speaker"} />
                <span>{reading === "playing" ? "Pausar" : "Ouvir"}</span>
              </button>
              <button type="button" className="aa-button" onClick={() => setAccess(true)} aria-label="Central de acessibilidade">
                Aa
              </button>
              <button type="button" className="bell-button" onClick={() => setBell(true)} aria-label={`Notificações, ${unread} não lidas`}>
                <Icon name="bell" />
                {unread > 0 && <i className="count">{unread}</i>}
              </button>
              <div className="profile-wrap">
                <button type="button" className="profile-button" onClick={() => setMenu(!menu)} aria-expanded={menu} aria-haspopup="menu">
                  <span aria-hidden="true">{initials(profile.name)}</span>
                  <div>
                    <strong>{profile.name}</strong>
                    <small>{roleNames[role]}</small>
                  </div>
                  <Icon name="arrow" size={16} />
                </button>
                {menu && (
                  <div className="profile-popover" role="menu">
                    <div className="profile-account">
                      <span>Tipo de conta</span>
                      <strong>{roleNames[role]}</strong>
                      <small>{session?.email}</small>
                    </div>
                    <hr />
                    <button type="button" role="menuitem" onClick={() => go("perfil")}>
                      Meu perfil <Icon name="user" size={17} />
                    </button>
                    <button type="button" role="menuitem" onClick={() => go("configuracoes")}>
                      Configurações <Icon name="gear" size={17} />
                    </button>
                    <button type="button" role="menuitem" onClick={signOut}>
                      Sair da conta <Icon name="back" size={17} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>
          <main className="page-content" id="conteudo-principal" tabIndex={-1} ref={mainRef}>
            {renderPage(role, route.page)}
          </main>
          <nav className="mobile-nav" aria-label="Navegação rápida">
            {items.slice(0, 4).map((x) => (
              <button type="button" className={activePage === x.page ? "active" : ""} aria-current={activePage === x.page ? "page" : undefined} onClick={() => go(x.page)} key={x.page}>
                <Icon name={x.icon} />
                <span>{x.label.split(" ")[0]}</span>
              </button>
            ))}
            <button type="button" onClick={() => setSide(true)}>
              <Icon name="menu" />
              <span>Menu</span>
            </button>
          </nav>
        </div>
        {bell && (
          <Drawer title="Notificações" close={() => setBell(false)}>
            {role === "ater" ? (
              <ul className="alert-list compact">
                {data.regionalAlerts.filter((a) => a.status === "Novo").slice(0, 5).map((a) => (
                  <li key={a.id} className="alert-item unread">
                    <span className={`alert-icon p-${a.priority}`}>
                      <Icon name="alert" />
                    </span>
                    <div className="alert-body">
                      <h3>{a.title}</h3>
                      <p>{a.regions}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <AlertList compact onNavigate={() => setBell(false)} />
            )}
            <Button kind="secondary" onClick={() => { setBell(false); go(alertsPage); }}>
              Ver todos os alertas
            </Button>
          </Drawer>
        )}
        {access && (
          <Drawer title="Acessibilidade" close={() => setAccess(false)}>
            <AccessibilityPanel prefs={prefs} updatePrefs={updatePrefs} reading={reading} startReading={startReading} pauseReading={pauseReading} resumeReading={resumeReading} stopReading={stopReading} goResources={() => { setAccess(false); go("acessibilidade"); }} />
          </Drawer>
        )}
        {reading !== "idle" && <AudioControls reading={reading} text={readText} speed={prefs.speed} setSpeed={(speed) => { updatePrefs({ speed }); stopReading(); }} pause={pauseReading} resume={resumeReading} stop={stopReading} />}
      </div>
    </ShellContext.Provider>
  );
}
