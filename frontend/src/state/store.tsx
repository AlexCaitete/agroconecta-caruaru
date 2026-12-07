import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  defaultProfiles,
  demoAccounts,
  seedActivity,
  seedCrops,
  seedDemands,
  seedHistory,
  seedLinks,
  seedNegotiations,
  seedOppFlags,
  seedRegionalAlerts,
  seedResponses,
  seedRouteRequests,
  seedVisits,
} from "../data/seed";
import { defaultAccessPrefs } from "../types";
import type {
  Account,
  AccessPrefs,
  ActivityItem,
  BuyerResponse,
  Crop,
  Demand,
  DemandLink,
  HistoryItem,
  Negotiation,
  OppFlags,
  Profile,
  RegionalAlert,
  Role,
  RouteRequest,
  Session,
  Visit,
} from "../types";

/** Dados de demonstração editáveis durante a sessão (persistidos no localStorage). */
export interface AppData {
  crops: Crop[];
  opp: Record<string, OppFlags>;
  demands: Demand[];
  negotiations: Negotiation[];
  responses: BuyerResponse[];
  links: DemandLink[];
  readAlerts: string[];
  regionalAlerts: RegionalAlert[];
  visits: Visit[];
  routeRequests: RouteRequest[];
  history: HistoryItem[];
  activity: ActivityItem[];
  drafts: Record<string, unknown>;
  notify: Record<string, boolean>;
}

export function seedData(): AppData {
  return JSON.parse(
    JSON.stringify({
      crops: seedCrops,
      opp: seedOppFlags,
      demands: seedDemands,
      negotiations: seedNegotiations,
      responses: seedResponses,
      links: seedLinks,
      readAlerts: [],
      regionalAlerts: seedRegionalAlerts,
      visits: seedVisits,
      routeRequests: seedRouteRequests,
      history: seedHistory,
      activity: seedActivity,
      drafts: {},
      notify: { clima: true, oportunidades: true, email: false, sync: true },
    }),
  ) as AppData;
}

const KEYS = {
  data: "agroconecta:data:v2",
  session: "agroconecta:session",
  accounts: "agroconecta:accounts",
  profiles: "agroconecta:profiles",
  prefs: "agroconecta-accessibility",
  ui: "agroconecta:ui",
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* armazenamento indisponível: o app continua funcionando em memória */
  }
}

export type ToastTone = "success" | "info" | "warning" | "danger";
interface ToastItem {
  id: number;
  text: string;
  tone: ToastTone;
}

interface AppContextValue {
  data: AppData;
  update: (fn: (d: AppData) => AppData) => void;
  resetDemo: () => void;
  toast: (text: string, tone?: ToastTone) => void;
  session: Session | null;
  accounts: Account[];
  signIn: (account: Account) => void;
  signOut: () => void;
  registerAccount: (account: Account) => void;
  changePassword: (email: string, password: string) => void;
  prefs: AccessPrefs;
  updatePrefs: (next: Partial<AccessPrefs>) => void;
  profile: Profile;
  saveProfile: (next: Profile) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp precisa estar dentro de <AppProvider>");
  return ctx;
}

/** Aplica as preferências de acessibilidade no elemento <html> (vale para todas as telas). */
function applyPrefs(prefs: AccessPrefs) {
  const root = document.documentElement;
  const classes: [string, boolean][] = [
    ["a11y-small", prefs.textScale === "small"],
    ["a11y-large", prefs.textScale === "large"],
    ["a11y-contrast", prefs.contrast],
    ["a11y-simple", prefs.simple],
    ["a11y-reduced", prefs.reducedMotion],
    ["a11y-links", prefs.highlightLinks],
  ];
  classes.forEach(([name, on]) => root.classList.toggle(name, on));
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData>(() => ({ ...seedData(), ...read<Partial<AppData>>(KEYS.data, {}) }));
  const [session, setSession] = useState<Session | null>(() => read<Session | null>(KEYS.session, null));
  const [accounts, setAccounts] = useState<Account[]>(() => read<Account[]>(KEYS.accounts, []));
  const [profiles, setProfiles] = useState<Record<string, Profile>>(() => read(KEYS.profiles, {}));
  const [prefs, setPrefs] = useState<AccessPrefs>(() => ({ ...defaultAccessPrefs, ...read(KEYS.prefs, {}) }));
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const toastId = useRef(0);

  useEffect(() => write(KEYS.data, data), [data]);
  useEffect(() => write(KEYS.session, session), [session]);
  useEffect(() => write(KEYS.accounts, accounts), [accounts]);
  useEffect(() => write(KEYS.profiles, profiles), [profiles]);
  useEffect(() => {
    write(KEYS.prefs, prefs);
    applyPrefs(prefs);
  }, [prefs]);

  const update = useCallback((fn: (d: AppData) => AppData) => setData((d) => fn(d)), []);
  const toast = useCallback((text: string, tone: ToastTone = "success") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 5000);
  }, []);
  const resetDemo = useCallback(() => {
    setData(seedData());
    try {
      localStorage.removeItem(KEYS.ui);
    } catch {
      /* ignore */
    }
    window.dispatchEvent(new Event("agroconecta:ui-reset"));
  }, []);

  const signIn = useCallback((account: Account) => {
    setSession({ role: account.role, name: account.name, email: account.email });
  }, []);
  const signOut = useCallback(() => setSession(null), []);
  const registerAccount = useCallback((account: Account) => {
    setAccounts((list) => [...list.filter((a) => a.email.toLowerCase() !== account.email.toLowerCase()), account]);
  }, []);
  const changePassword = useCallback((email: string, password: string) => {
    setAccounts((list) => {
      const lower = email.toLowerCase();
      const existing = list.find((a) => a.email.toLowerCase() === lower);
      if (existing) return list.map((a) => (a === existing ? { ...a, password } : a));
      const demo = demoAccounts.find((a) => a.email.toLowerCase() === lower);
      return demo ? [...list, { ...demo, password }] : list;
    });
  }, []);
  const updatePrefs = useCallback((next: Partial<AccessPrefs>) => setPrefs((p) => ({ ...p, ...next })), []);

  const role = session?.role ?? "produtor";
  const profileKey = `${role}:${session?.email ?? ""}`;
  const profile: Profile = useMemo(() => {
    const base = defaultProfiles[role];
    const saved = profiles[profileKey];
    return { ...base, ...(session && !demoAccounts.some((a) => a.email === session.email) ? { name: session.name } : {}), ...saved };
  }, [profiles, profileKey, role, session]);
  const saveProfile = useCallback(
    (next: Profile) => {
      setProfiles((p) => ({ ...p, [profileKey]: next }));
      setSession((s) => (s ? { ...s, name: next.name } : s));
    },
    [profileKey],
  );

  const value: AppContextValue = {
    data,
    update,
    resetDemo,
    toast,
    session,
    accounts,
    signIn,
    signOut,
    registerAccount,
    changePassword,
    prefs,
    updatePrefs,
    profile,
    saveProfile,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

/**
 * Estado de interface (filtros, abas, modo de visualização) que permanece durante a navegação
 * e entre recarregamentos. Cada chave guarda um valor serializável.
 */
export function useUiState<T>(key: string, initial: T): [T, (v: T | ((p: T) => T)) => void] {
  const load = () => {
    const all = read<Record<string, T>>(KEYS.ui, {});
    return key in all ? all[key] : initial;
  };
  const [value, setValue] = useState<T>(load);
  useEffect(() => {
    const onReset = () => setValue(initial);
    window.addEventListener("agroconecta:ui-reset", onReset);
    return () => window.removeEventListener("agroconecta:ui-reset", onReset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const set = useCallback(
    (v: T | ((p: T) => T)) => {
      setValue((prev) => {
        const next = typeof v === "function" ? (v as (p: T) => T)(prev) : v;
        const all = read<Record<string, unknown>>(KEYS.ui, {});
        all[key] = next;
        write(KEYS.ui, all);
        return next;
      });
    },
    [key],
  );
  return [value, set];
}

export function useRole(): Role {
  return useApp().session?.role ?? "produtor";
}

