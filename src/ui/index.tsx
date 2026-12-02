import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import logo from "../assets/agroconecta-logo.png";
import { paths } from "./paths";

export const DEMO_MESSAGE = "Esta função está disponível apenas como demonstração neste protótipo.";

/* ------------------------------------------------------------------ */
/* Básicos                                                              */
/* ------------------------------------------------------------------ */

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {paths[name] || paths.leaf}
    </svg>
  );
}

export function Button({
  children,
  onClick,
  kind = "primary",
  icon,
  type = "button",
  disabled = false,
  full = false,
  ariaLabel,
  className = "",
}: {
  children: ReactNode;
  onClick?: () => void;
  kind?: "primary" | "secondary" | "ghost" | "danger" | "danger-outline";
  icon?: string;
  type?: "button" | "submit";
  disabled?: boolean;
  full?: boolean;
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
      className={`btn btn-${kind} ${full ? "btn-full" : ""} ${className}`}
    >
      {icon && <Icon name={icon} />}
      {children}
    </button>
  );
}

export function Logo({ onClick, light = false }: { onClick?: () => void; light?: boolean }) {
  return (
    <button className={`logo-button ${light ? "logo-light" : ""}`} onClick={onClick} aria-label="Ir para o início">
      <img src={logo} alt="AgroConecta Caruaru" />
    </button>
  );
}

export function StatusBadge({
  text,
  icon,
  tone = "neutral",
}: {
  text: string;
  icon: string;
  tone?: "success" | "warning" | "danger" | "info" | "neutral";
}) {
  return (
    <span className={`status-badge ${tone}`}>
      <Icon name={icon} size={15} />
      {text}
    </span>
  );
}

/** Mapeia um texto de status comum para ícone + tom (nunca só pela cor). */
export function statusProps(status: string): { icon: string; tone: "success" | "warning" | "danger" | "info" | "neutral" } {
  const s = status.toLowerCase();
  if (["ativa", "ativo", "concluída", "contato autorizado", "em dia", "baixo", "acompanhado", "aberta", "oportunidade"].includes(s))
    return { icon: "check", tone: "success" };
  if (["prazo próximo", "pronta para colher", "aguardando resposta", "visita pendente", "médio", "média", "novo", "rascunho", "solicitada"].includes(s))
    return { icon: "clock", tone: "warning" };
  if (["encerrada", "cancelada", "alto", "alta", "atenção", "arquivado"].includes(s))
    return { icon: s === "arquivado" ? "archive" : "alert", tone: s === "arquivado" ? "neutral" : "danger" };
  if (["em conversa", "em negociação", "finalizada", "baixa", "informativa"].includes(s))
    return { icon: s === "em conversa" ? "message" : "info", tone: "info" };
  return { icon: "info", tone: "neutral" };
}
export function AutoBadge({ text }: { text: string }) {
  const p = statusProps(text);
  return <StatusBadge text={text} icon={p.icon} tone={p.tone} />;
}

/* ------------------------------------------------------------------ */
/* Estrutura de página                                                 */
/* ------------------------------------------------------------------ */

export function PageHead({
  eyebrow,
  title,
  description,
  action,
  back,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  back?: () => void;
}) {
  return (
    <div className="page-head">
      <div className="page-head-text">
        {back && (
          <button type="button" className="back-link" onClick={back}>
            <Icon name="back" /> Voltar
          </button>
        )}
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="page-head-action">{action}</div>}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
  id,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  id?: string;
}) {
  return (
    <section className="panel" id={id}>
      <header>
        <h2>{title}</h2>
        {action}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  );
}

export function PanelLink({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="panel-link" onClick={onClick}>
      {children}
    </button>
  );
}

export function Stat({
  icon,
  label,
  value,
  detail,
  tone = "green",
  onClick,
}: {
  icon: string;
  label: string;
  value: string;
  detail: string;
  tone?: string;
  onClick?: () => void;
}) {
  const body = (
    <>
      <div className={`stat-icon ${tone}`}>
        <Icon name={icon} />
      </div>
      <div className="stat-text">
        <span>{label}</span>
        <strong>{value}</strong>
        <small>{detail}</small>
      </div>
    </>
  );
  return onClick ? (
    <button type="button" className="stat-card stat-button" onClick={onClick}>
      {body}
    </button>
  ) : (
    <article className="stat-card">{body}</article>
  );
}

export function MetaGrid({ items, cols = 2 }: { items: [string, ReactNode][]; cols?: 2 | 3 | 4 }) {
  return (
    <dl className={`meta-grid cols-${cols}`}>
      {items.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Lista com divisórias apenas entre os itens. */
export function RowList({
  rows,
}: {
  rows: { id: string; title: string; subtitle?: string; meta?: ReactNode; onClick?: () => void; leading?: string }[];
}) {
  return (
    <ul className="row-list">
      {rows.map((r, i) => {
        const inner = (
          <>
            <span className="row-icon" aria-hidden="true">
              {r.leading ?? i + 1}
            </span>
            <span className="row-text">
              <strong>{r.title}</strong>
              {r.subtitle && <small>{r.subtitle}</small>}
            </span>
            {r.meta && <span className="row-meta">{r.meta}</span>}
          </>
        );
        return (
          <li key={r.id}>
            {r.onClick ? (
              <button type="button" className="row-item" onClick={r.onClick}>
                {inner}
              </button>
            ) : (
              <div className="row-item">{inner}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function Progress({
  label = "Progresso do ciclo",
  value,
  compact = false,
}: {
  label?: string;
  value: number;
  compact?: boolean;
}) {
  return (
    <div className={`progress-block ${compact ? "compact" : ""}`}>
      <div className="progress-label">
        <span>{label}</span>
        <b>{value}%</b>
      </div>
      <div
        className="progress-line"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
      >
        <i style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

export function MatchRing({ percent }: { percent: number }) {
  return (
    <span className="match-ring" aria-label={`${percent}% compatível`}>
      <strong>{percent}%</strong>
      <small>compatível</small>
    </span>
  );
}

/** Item de "Produtores recomendados": compatibilidade | informações | ação. */
export function RecommendedItem({
  percent,
  name,
  details,
  badge = "Perfil verificado",
  actionLabel = "Ver perfil",
  onAction,
}: {
  percent: number;
  name: string;
  details: string;
  badge?: string;
  actionLabel?: string;
  onAction: () => void;
}) {
  return (
    <li className="rec-item">
      <div className="rec-score">
        <MatchRing percent={percent} />
      </div>
      <div className="rec-info">
        <h3>{name}</h3>
        <p>{details}</p>
        <span className="verified">
          <Icon name="shield" size={16} /> {badge}
        </span>
      </div>
      <div className="rec-action">
        <button type="button" className="btn btn-secondary" onClick={onAction} aria-label={`${actionLabel}: ${name}`}>
          {actionLabel}
        </button>
      </div>
    </li>
  );
}

export function RecommendedList({ children }: { children: ReactNode }) {
  return <ul className="rec-list">{children}</ul>;
}

/* ------------------------------------------------------------------ */
/* Filtros, abas e alternância de visão                                */
/* ------------------------------------------------------------------ */

export interface FilterDef {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}

export function FilterBar({
  search,
  onSearch,
  placeholder = "Buscar por cultura ou palavra-chave",
  filters = [],
  onClear,
  children,
  hideSearch = false,
}: {
  hideSearch?: boolean;
  search: string;
  onSearch: (v: string) => void;
  placeholder?: string;
  filters?: FilterDef[];
  onClear?: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  const active = Boolean(search) || filters.some((f) => f.value !== f.options[0]);
  return (
    <div className="filters" role="search">
      {!hideSearch && (
        <div className="filter-search">
          <label htmlFor={`${id}-q`} className="sr-only">
            Buscar
          </label>
          <Icon name="search" />
          <input
            id={`${id}-q`}
            type="search"
            value={search}
            placeholder={placeholder}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
      )}
      {filters.map((f) => (
        <div className="filter-select" key={f.label}>
          <label htmlFor={`${id}-${f.label}`} className="sr-only">
            {f.label}
          </label>
          <select id={`${id}-${f.label}`} value={f.value} onChange={(e) => f.onChange(e.target.value)}>
            {f.options.map((o) => (
              <option key={o} value={o}>
                {o}
              </option>
            ))}
          </select>
        </div>
      ))}
      {children}
      {onClear && active && (
        <Button kind="ghost" icon="close" onClick={onClear}>
          Limpar filtros
        </Button>
      )}
    </div>
  );
}

export function Tabs({
  items,
  value,
  onChange,
  label = "Seções",
}: {
  items: { id: string; label: string; count?: number }[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = (i + (e.key === "ArrowRight" ? 1 : items.length - 1)) % items.length;
    onChange(items[next].id);
    (e.currentTarget.parentElement?.children[next] as HTMLElement | undefined)?.focus();
  };
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {items.map((x, i) => (
        <button
          type="button"
          role="tab"
          aria-selected={x.id === value}
          tabIndex={x.id === value ? 0 : -1}
          className={x.id === value ? "active" : ""}
          onClick={() => onChange(x.id)}
          onKeyDown={(e) => onKey(e, i)}
          key={x.id}
        >
          {x.label}
          {x.count !== undefined && <span aria-label={`${x.count} itens`}>{x.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function ViewToggle({
  value,
  onChange,
  options,
  label = "Modo de visualização",
}: {
  value: string;
  onChange: (v: string) => void;
  options: { id: string; label: string; icon: string }[];
  label?: string;
}) {
  return (
    <div className="view-toggle" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          type="button"
          key={o.id}
          className={value === o.id ? "active" : ""}
          aria-pressed={value === o.id}
          onClick={() => onChange(o.id)}
        >
          <Icon name={o.icon} size={18} /> {o.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Stepper                                                              */
/* ------------------------------------------------------------------ */

export function Stepper({
  steps,
  current,
  label = "Etapas do formulário",
}: {
  steps: { title: string; description?: string }[];
  current: number;
  label?: string;
}) {
  const pct = Math.round((current / steps.length) * 100);
  return (
    <nav className="stepper-wrap" aria-label={label}>
      <ol className="stepper">
        {steps.map((s, i) => {
          const n = i + 1;
          const state = n < current ? "done" : n === current ? "current" : "todo";
          return (
            <li key={s.title} className={`step ${state}`} aria-current={state === "current" ? "step" : undefined}>
              <span className="step-dot" aria-hidden="true">
                {state === "done" ? <Icon name="check" size={18} /> : n}
              </span>
              <span className="step-text">
                <strong>{s.title}</strong>
                {s.description && <small>{s.description}</small>}
                <span className="sr-only">
                  {state === "done" ? "Etapa concluída" : state === "current" ? "Etapa atual" : "Etapa futura"}
                </span>
              </span>
              {i < steps.length - 1 && <span className="step-line" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
      <div className="stepper-compact">
        <div className="stepper-compact-head">
          <span>
            Etapa {current} de {steps.length}
          </span>
          <b>{pct}%</b>
        </div>
        <strong>{steps[current - 1]?.title}</strong>
        <div
          className="progress-line"
          role="progressbar"
          aria-label={`Etapa ${current} de ${steps.length}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
        >
          <i style={{ width: `${pct}%` }} />
        </div>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ */
/* Formulários                                                          */
/* ------------------------------------------------------------------ */

export interface FieldProps {
  label: string;
  value?: string;
  onChange?: (v: string) => void;
  type?: string;
  as?: "input" | "select" | "textarea";
  options?: (string | { value: string; label: string })[];
  placeholder?: string;
  required?: boolean;
  help?: string;
  example?: string;
  error?: string;
  success?: string;
  disabled?: boolean;
  readOnly?: boolean;
  rows?: number;
  min?: string;
  max?: string;
  adornment?: ReactNode;
  autoComplete?: string;
  name?: string;
  inputMode?: "numeric" | "decimal" | "email" | "tel" | "text";
}

export function Field(p: FieldProps) {
  const id = useId();
  const helpId = `${id}-help`;
  const errId = `${id}-error`;
  const describedBy = [p.help || p.example ? helpId : "", p.error ? errId : ""].filter(Boolean).join(" ");
  const common = {
    id,
    name: p.name,
    "aria-invalid": p.error ? true : undefined,
    "aria-describedby": describedBy || undefined,
    "aria-required": p.required || undefined,
    disabled: p.disabled,
  } as const;
  const as = p.as ?? (p.options ? "select" : "input");
  let control: ReactNode;
  if (as === "select") {
    control = (
      <select {...common} value={p.value} onChange={(e) => p.onChange?.(e.target.value)}>
        {(p.options ?? []).map((o) => {
          const v = typeof o === "string" ? o : o.value;
          const l = typeof o === "string" ? o : o.label;
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    );
  } else if (as === "textarea") {
    control = (
      <textarea
        {...common}
        rows={p.rows ?? 4}
        value={p.value}
        placeholder={p.placeholder}
        readOnly={p.readOnly}
        onChange={(e) => p.onChange?.(e.target.value)}
      />
    );
  } else {
    control = (
      <input
        {...common}
        type={p.type ?? "text"}
        value={p.value}
        placeholder={p.placeholder}
        readOnly={p.readOnly}
        min={p.min}
        max={p.max}
        autoComplete={p.autoComplete}
        inputMode={p.inputMode}
        onChange={(e) => p.onChange?.(e.target.value)}
      />
    );
  }
  return (
    <div className={`field ${p.error ? "field-error" : ""} ${p.success ? "field-success" : ""}`}>
      <label htmlFor={id}>
        {p.label}
        {p.required && <b className="required-text"> (obrigatório)</b>}
      </label>
      {(p.help || p.example) && (
        <small className="field-help" id={helpId}>
          {p.help}
          {p.example && <span> Exemplo: {p.example}</span>}
        </small>
      )}
      <div className="field-control">
        {control}
        {p.adornment}
      </div>
      {p.error && (
        <small className="field-message error-message" id={errId} role="alert">
          <Icon name="alert" size={16} /> {p.error}
        </small>
      )}
      {p.success && (
        <small className="field-message success-message">
          <Icon name="check" size={16} /> {p.success}
        </small>
      )}
    </div>
  );
}

export function CheckField({
  label,
  checked,
  onChange,
  error,
}: {
  label: ReactNode;
  checked: boolean;
  onChange: (v: boolean) => void;
  error?: string;
}) {
  return (
    <div className="check-field">
      <label className="check-row">
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
        <span>{label}</span>
      </label>
      {error && (
        <small className="field-message error-message" role="alert">
          <Icon name="alert" size={16} /> {error}
        </small>
      )}
    </div>
  );
}

export function ErrorSummary({ errors }: { errors: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (errors.length) ref.current?.focus();
  }, [errors.length]);
  if (!errors.length) return null;
  return (
    <div className="error-summary" role="alert" tabIndex={-1} ref={ref}>
      <Icon name="alert" />
      <div>
        <h2>
          {errors.length === 1 ? "Há 1 campo para corrigir" : `Há ${errors.length} campos para corrigir`}
        </h2>
        <ul>
          {errors.map((e) => (
            <li key={e}>{e}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Tabelas responsivas                                                  */
/* ------------------------------------------------------------------ */

export interface Column<T> {
  header: string;
  cell: (row: T) => ReactNode;
  primary?: boolean;
}
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
}: {
  caption: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
}) {
  return (
    <div className="table-card">
      <table className="rtable">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((c) => (
              <th scope="col" key={c.header}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={rowKey(r)}>
              {columns.map((c) =>
                c.primary ? (
                  <th scope="row" data-label={c.header} key={c.header}>
                    {c.cell(r)}
                  </th>
                ) : (
                  <td data-label={c.header} key={c.header}>
                    {c.cell(r)}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Estados                                                              */
/* ------------------------------------------------------------------ */

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      <span>
        <Icon name={icon} size={32} />
      </span>
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function NoResults({ onClear }: { onClear?: () => void }) {
  return (
    <Empty
      icon="search"
      title="Nenhum resultado"
      text="Não encontramos itens com os filtros atuais. Tente outra palavra ou limpe os filtros."
      action={onClear && <Button kind="secondary" onClick={onClear}>Limpar filtros</Button>}
    />
  );
}

export function Loading({ label = "Carregando..." }: { label?: string }) {
  return (
    <div className="loading-state" role="status">
      <span className="spinner" aria-hidden="true" />
      {label}
    </div>
  );
}

export function Success({ title, text, action }: { title: string; text: string; action: ReactNode }) {
  return (
    <div className="success-state" role="status">
      <span>
        <Icon name="check" size={34} />
      </span>
      <h1>{title}</h1>
      <p>{text}</p>
      <div className="success-actions">{action}</div>
    </div>
  );
}

export function DemoNote({ children = DEMO_MESSAGE }: { children?: ReactNode }) {
  return (
    <p className="demo-note">
      <Icon name="info" size={18} /> {children}
    </p>
  );
}

export function Notice({
  tone = "info",
  icon = "info",
  title,
  children,
}: {
  tone?: "info" | "success" | "warning" | "danger";
  icon?: string;
  title?: string;
  children: ReactNode;
}) {
  return (
    <div className={`notice notice-${tone}`} role={tone === "danger" ? "alert" : "status"}>
      <Icon name={icon} />
      <div>
        {title && <strong>{title}</strong>}
        <p>{children}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Diálogos                                                             */
/* ------------------------------------------------------------------ */

const FOCUSABLE =
  'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useDialog(close: () => void, ref: React.RefObject<HTMLElement | null>, initialSelector?: string) {
  useEffect(() => {
    const origin = document.activeElement as HTMLElement | null;
    const target = initialSelector
      ? ref.current?.querySelector<HTMLElement>(initialSelector)
      : ref.current?.querySelector<HTMLElement>("[data-autofocus], .dialog-close");
    target?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        close();
      }
      if (event.key === "Tab") {
        const focusable = Array.from(ref.current?.querySelectorAll<HTMLElement>(FOCUSABLE) || []);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      origin?.focus?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export function Drawer({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const titleId = useId();
  useDialog(close, ref);
  return (
    <div className="overlay" onMouseDown={close}>
      <aside
        className="drawer"
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header>
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="dialog-close" onClick={close} aria-label={`Fechar ${title}`}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </aside>
    </div>
  );
}

export function Modal({
  title,
  close,
  children,
  size = "md",
  initialFocusSelector,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  size?: "sm" | "md" | "lg";
  initialFocusSelector?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useDialog(close, ref, initialFocusSelector);
  return (
    <div className="overlay modal-overlay" onMouseDown={close}>
      <div
        className={`modal modal-${size}`}
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal-head">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="dialog-close" onClick={close} aria-label="Fechar janela">
            <Icon name="close" />
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

export function ConfirmDialog({
  title,
  text,
  confirmLabel,
  onConfirm,
  onCancel,
  danger = false,
}: {
  title: string;
  text: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  danger?: boolean;
}) {
  return (
    <Modal title={title} close={onCancel} size="sm" initialFocusSelector="[data-autofocus]">
      <div className="confirm-dialog">
        <span className={`confirm-icon ${danger ? "danger" : ""}`}>
          <Icon name={danger ? "alert" : "info"} />
        </span>
        <p>{text}</p>
        <small className="keyboard-hint">Pressione Esc para fechar esta janela.</small>
        <div className="dialog-actions">
          <button type="button" className="btn btn-secondary" data-autofocus onClick={onCancel}>
            Cancelar
          </button>
          <Button kind={danger ? "danger" : "primary"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

export function ToggleRow({
  title,
  text,
  on,
  onToggle,
  danger = false,
}: {
  title: string;
  text: string;
  on: boolean;
  onToggle: () => void;
  danger?: boolean;
}) {
  return (
    <div className={`toggle-row ${danger ? "danger-row" : ""}`}>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
        <small>{on ? "Ligado" : "Desligado"}</small>
      </div>
      <button
        type="button"
        className={`toggle ${on ? "on" : ""}`}
        onClick={onToggle}
        role="switch"
        aria-checked={on}
        aria-label={title}
      >
        <i />
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Pequenos auxiliares                                                  */
/* ------------------------------------------------------------------ */

export function Chip({ children, icon }: { children: ReactNode; icon?: string }) {
  return (
    <span className="chip">
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

export function ResultCount({ shown, total, noun = "itens" }: { shown: number; total: number; noun?: string }) {
  return (
    <p className="result-count" role="status">
      Mostrando {shown} de {total} {noun}
    </p>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="section-title">{children}</h2>;
}
