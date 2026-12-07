import { useState } from "react";
import type { FormEvent } from "react";
import { demoAccounts } from "../data/seed";
import { useApp } from "../state/store";
import type { Account, Role } from "../types";
import { Button, CheckField, ErrorSummary, Field, Icon, Logo, Notice } from "../ui";

export type AuthMode = "login" | "register" | "recover";

const roles: { id: Role; title: string; text: string }[] = [
  { id: "produtor", title: "Produtor", text: "Cultivo e comercializo" },
  { id: "comprador", title: "Comprador", text: "Busco produtos locais" },
  { id: "ater", title: "Técnico ATER", text: "Acompanho o território" },
];
const roleTitle = (r: Role) => roles.find((x) => x.id === r)!.title;
const emailOk = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.trim());

function RoleChoice({ value, onChange, legend }: { value: Role; onChange: (r: Role) => void; legend: string }) {
  return (
    <fieldset className="role-fieldset">
      <legend>{legend}</legend>
      <div className="role-choice">
        {roles.map((r) => (
          <button type="button" key={r.id} className={value === r.id ? "selected" : ""} role="radio" aria-checked={value === r.id} onClick={() => onChange(r.id)}>
            <span className="radio" aria-hidden="true" />
            <span>
              <strong>{r.title}</strong>
              <small>{r.text}</small>
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function PasswordField(p: { label: string; value: string; onChange: (v: string) => void; error?: string; help?: string; autoComplete?: string }) {
  const [show, setShow] = useState(false);
  return (
    <Field
      label={p.label}
      required
      type={show ? "text" : "password"}
      value={p.value}
      onChange={p.onChange}
      error={p.error}
      help={p.help}
      autoComplete={p.autoComplete}
      adornment={
        <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Ocultar senha" : "Mostrar senha"} aria-pressed={show}>
          <Icon name="eye" />
        </button>
      }
    />
  );
}

export function Auth({ mode, setMode }: { mode: AuthMode; setMode: (m: AuthMode | "home") => void }) {
  return (
    <div className="auth-page">
      <a className="skip-link" href="#conteudo-principal">
        Pular para o conteúdo principal
      </a>
      <aside className="auth-aside">
        <Logo light onClick={() => setMode("home")} />
        <div>
          <span className="eyebrow">AgroConecta Caruaru</span>
          <h1>{mode === "register" ? "Faça parte desta rede que fortalece o campo." : "Sua produção, suas conexões, suas oportunidades."}</h1>
          <p>Uma plataforma pública e segura para a agricultura familiar do nosso município.</p>
        </div>
        <small>Caruaru, Pernambuco</small>
      </aside>
      <main className="auth-main" id="conteudo-principal">
        <button type="button" className="back-link" onClick={() => setMode("home")}>
          <Icon name="back" /> Voltar para a Home
        </button>
        <div className="auth-card app-shell">
          <Logo onClick={() => setMode("home")} />
          {mode === "login" && <Login setMode={setMode} />}
          {mode === "register" && <Register setMode={setMode} />}
          {mode === "recover" && <Recover setMode={setMode} />}
        </div>
      </main>
    </div>
  );
}

/* ------------------------------ Login ------------------------------ */

function Login({ setMode }: { setMode: (m: AuthMode | "home") => void }) {
  const { accounts, signIn } = useApp();
  const [role, setRole] = useState<Role>("produtor");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [fieldErr, setFieldErr] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const demo = demoAccounts.find((a) => a.role === role)!;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const fe: typeof fieldErr = {};
    if (!email.trim()) fe.email = "Informe seu e-mail.";
    else if (!emailOk(email)) fe.email = "Digite um e-mail válido. Exemplo: nome@exemplo.com.";
    if (!password) fe.password = "Informe sua senha.";
    setFieldErr(fe);
    setError("");
    if (fe.email || fe.password) return;
    const lower = email.trim().toLowerCase();
    const account = accounts.find((a) => a.email.toLowerCase() === lower) ?? demoAccounts.find((a) => a.email.toLowerCase() === lower);
    if (!account || account.password !== password) return setError("E-mail ou senha incorretos. Confira os dados e tente novamente.");
    if (account.role !== role) return setError(`Este e-mail pertence ao perfil ${roleTitle(account.role)}. Escolha esse perfil acima para entrar.`);
    setLoading(true);
    window.setTimeout(() => signIn(account), 400);
  };

  return (
    <>
      <div className="auth-title">
        <span>Bem-vindo de volta</span>
        <h2>Acesse sua conta</h2>
        <p>Escolha seu perfil e informe seus dados para entrar.</p>
      </div>
      <form onSubmit={submit} noValidate>
        <RoleChoice value={role} onChange={(r) => { setRole(r); setError(""); }} legend="Entrar como" />
        {error && (
          <div className="form-error" role="alert">
            <Icon name="alert" /> {error}
          </div>
        )}
        <Field label="E-mail" required type="email" value={email} onChange={setEmail} error={fieldErr.email} autoComplete="username" placeholder="seuemail@exemplo.com" />
        <PasswordField label="Senha" value={password} onChange={setPassword} error={fieldErr.password} autoComplete="current-password" />
        <div className="form-between">
          <span />
          <button type="button" onClick={() => setMode("recover")}>
            Esqueci minha senha
          </button>
        </div>
        <div className="demo-credentials">
          <p>
            <strong>Acesso de demonstração ({roleTitle(role)})</strong>
          </p>
          <p>
            {demo.email} • senha {demo.password}
          </p>
          <Button kind="secondary" onClick={() => { setEmail(demo.email); setPassword(demo.password); setError(""); setFieldErr({}); }}>
            Preencher dados de demonstração
          </Button>
        </div>
        <div className="auth-actions">
          <Button type="submit" disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </div>
      </form>
      <p className="auth-switch">
        Ainda não tem conta? <button type="button" onClick={() => setMode("register")}>Criar conta</button>
      </p>
    </>
  );
}

/* ----------------------------- Cadastro ----------------------------- */

interface RegForm {
  role: Role;
  name: string;
  email: string;
  phone: string;
  password: string;
  confirm: string;
  org: string;
  doc: string;
  area: string;
  place: string;
  terms: boolean;
  lgpd: boolean;
}
const blankReg: RegForm = { role: "produtor", name: "", email: "", phone: "", password: "", confirm: "", org: "", doc: "", area: "", place: "", terms: false, lgpd: false };

function Register({ setMode }: { setMode: (m: AuthMode | "home") => void }) {
  const { accounts, registerAccount, signIn } = useApp();
  const [step, setStep] = useState(1);
  const [f, setF] = useState<RegForm>(blankReg);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<Account | null>(null);
  const set = <K extends keyof RegForm>(k: K) => (v: RegForm[K]) => {
    setF((x) => ({ ...x, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };
  const titles = ["Escolha seu perfil", "Seus dados de acesso", "Conte sobre sua atuação", "Revise seus dados"];
  const orgLabel = f.role === "produtor" ? "Nome da propriedade ou grupo" : f.role === "comprador" ? "Empresa ou instituição" : "Órgão ou instituição";

  const validate = (s: number) => {
    const e: Record<string, string> = {};
    if (s === 2) {
      if (f.name.trim().length < 3) e.name = "Informe seu nome completo.";
      if (!emailOk(f.email)) e.email = "Digite um e-mail válido. Exemplo: nome@exemplo.com.";
      else if ([...accounts, ...demoAccounts].some((a) => a.email.toLowerCase() === f.email.trim().toLowerCase())) e.email = "Já existe uma conta com este e-mail. Use outro ou volte para entrar.";
      if (!/^\(\d{2}\)\s?\d{4,5}-?\d{4}$/.test(f.phone.trim())) e.phone = "Informe o telefone com DDD. Exemplo: (81) 99999-0000.";
      if (f.password.length < 8) e.password = "A senha precisa ter pelo menos 8 caracteres.";
      if (f.confirm !== f.password) e.confirm = "A confirmação precisa ser igual à senha.";
    }
    if (s === 3) {
      if (!f.org.trim()) e.org = `Informe: ${orgLabel.toLowerCase()}.`;
      if (!f.place.trim()) e.place = "Informe a comunidade, bairro ou área de atuação.";
    }
    if (s === 4) {
      if (!f.terms) e.terms = "Para concluir, aceite os Termos de Uso.";
      if (!f.lgpd) e.lgpd = "Para concluir, concorde com o uso dos dados conforme a LGPD.";
    }
    setErrors(e);
    return !Object.values(e).some(Boolean);
  };
  const finish = (ev: FormEvent) => {
    ev.preventDefault();
    if (step < 4) return validate(step) && setStep(step + 1);
    if (!validate(4)) return;
    const account: Account = { name: f.name.trim(), email: f.email.trim(), password: f.password, role: f.role, organization: f.org.trim() };
    registerAccount(account);
    setCreated(account);
  };

  if (created)
    return (
      <div className="auth-success" role="status">
        <span className="auth-success-icon">
          <Icon name="check" size={34} />
        </span>
        <h2>Cadastro concluído!</h2>
        <p>
          Sua conta de <strong>{roleTitle(created.role)}</strong> foi criada neste aparelho (protótipo). Vamos abrir a sua área.
        </p>
        <div className="auth-actions">
          <Button onClick={() => signIn(created)}>Abrir minha área</Button>
          <Button kind="secondary" onClick={() => setMode("login")}>
            Ir para o login
          </Button>
        </div>
      </div>
    );

  return (
    <>
      <div className="auth-title">
        <span>Etapa {step} de 4</span>
        <h2>{titles[step - 1]}</h2>
        <p>{step === 1 ? "Escolha com atenção: o tipo de conta não poderá ser alterado após concluir o cadastro." : step === 2 ? "Use um e-mail e uma senha que só você conheça." : step === 3 ? "Essas informações ajudam a personalizar a plataforma." : "Confira tudo antes de concluir."}</p>
      </div>
      <div className="progress" role="progressbar" aria-label={`Etapa ${step} de 4`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={step * 25}>
        <i style={{ width: `${step * 25}%` }} />
      </div>
      <form onSubmit={finish} noValidate>
        <ErrorSummary errors={Object.values(errors).filter(Boolean)} />
        {step === 1 && <RoleChoice value={f.role} onChange={set("role")} legend="Tipo de conta" />}
        {step === 2 && (
          <>
            <Field label="Nome completo" required value={f.name} onChange={set("name")} error={errors.name} autoComplete="name" example="Maria José da Silva" />
            <Field label="E-mail" required type="email" value={f.email} onChange={set("email")} error={errors.email} autoComplete="email" example="maria@exemplo.com" />
            <Field label="Telefone" required value={f.phone} onChange={set("phone")} error={errors.phone} inputMode="tel" autoComplete="tel" example="(81) 99999-0000" />
            <PasswordField label="Senha" value={f.password} onChange={set("password")} error={errors.password} help="Use pelo menos oito caracteres." autoComplete="new-password" />
            <PasswordField label="Confirmar senha" value={f.confirm} onChange={set("confirm")} error={errors.confirm} autoComplete="new-password" />
          </>
        )}
        {step === 3 && (
          <>
            <Field label={orgLabel} required value={f.org} onChange={set("org")} error={errors.org} />
            <Field label="Comunidade, bairro ou área de atuação" required value={f.place} onChange={set("place")} error={errors.place} />
            <Field label="Documento (opcional)" value={f.doc} onChange={set("doc")} help="Não use dados reais neste protótipo." />
          </>
        )}
        {step === 4 && (
          <div className="review-box">
            {([["Perfil", roleTitle(f.role)], ["Nome", f.name], ["E-mail", f.email], ["Telefone", f.phone], [orgLabel, f.org], ["Atuação", f.place], ["Município", "Caruaru — PE"]] as const).map(([k, v]) => (
              <div key={k}>
                <span>{k}</span>
                <strong>{v}</strong>
              </div>
            ))}
            <CheckField label="Aceito os Termos de Uso" checked={f.terms} onChange={set("terms")} error={errors.terms} />
            <CheckField label="Concordo com o uso dos dados conforme a LGPD" checked={f.lgpd} onChange={set("lgpd")} error={errors.lgpd} />
          </div>
        )}
        <div className="auth-actions">
          {step > 1 && (
            <Button kind="secondary" onClick={() => { setErrors({}); setStep(step - 1); }}>
              Voltar
            </Button>
          )}
          <Button type="submit">{step < 4 ? "Continuar" : "Concluir cadastro"}</Button>
        </div>
      </form>
      <p className="auth-switch">
        Já possui uma conta? <button type="button" onClick={() => setMode("login")}>Entrar</button>
      </p>
    </>
  );
}

/* ---------------------------- Recuperação --------------------------- */

function Recover({ setMode }: { setMode: (m: AuthMode | "home") => void }) {
  const { accounts, changePassword } = useApp();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [pwd, setPwd] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [err, setErr] = useState("");
  const titles = ["Esqueceu sua senha?", "Confira seu e-mail", "Crie uma nova senha", "Senha alterada!"];
  const texts = ["Informe o e-mail da sua conta.", "Neste protótipo nenhum e-mail é enviado. Use o código de demonstração 123456.", "Use uma senha forte e fácil de lembrar.", "Agora você já pode entrar novamente."];
  const next = (ev: FormEvent) => {
    ev.preventDefault();
    setErr("");
    if (step === 1) {
      const known = [...accounts, ...demoAccounts].some((a) => a.email.toLowerCase() === email.trim().toLowerCase());
      if (!emailOk(email)) return setErr("Digite um e-mail válido. Exemplo: nome@exemplo.com.");
      if (!known) return setErr("Não encontramos uma conta com este e-mail.");
    }
    if (step === 2 && code.replace(/\s/g, "") !== "123456") return setErr("Código incorreto. Digite 123456 (código de demonstração).");
    if (step === 3) {
      if (pwd.length < 8) return setErr("A nova senha precisa ter pelo menos 8 caracteres.");
      if (pwd !== pwd2) return setErr("A confirmação precisa ser igual à nova senha.");
      changePassword(email.trim(), pwd);
    }
    setStep(step + 1);
  };
  return (
    <>
      <div className="auth-title">
        <span>Recuperar acesso • Etapa {step} de 4</span>
        <h2>{titles[step - 1]}</h2>
        <p>{texts[step - 1]}</p>
      </div>
      <div className="progress" role="progressbar" aria-label={`Etapa ${step} de 4`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={step * 25}>
        <i style={{ width: `${step * 25}%` }} />
      </div>
      <form onSubmit={next} noValidate>
        {err && (
          <div className="form-error" role="alert">
            <Icon name="alert" /> {err}
          </div>
        )}
        {step === 1 && <Field label="E-mail" required type="email" value={email} onChange={setEmail} autoComplete="username" />}
        {step === 2 && <Field label="Código de verificação" required value={code} onChange={setCode} inputMode="numeric" example="123456" />}
        {step === 3 && (
          <>
            <PasswordField label="Nova senha" value={pwd} onChange={setPwd} help="Mínimo de 8 caracteres." autoComplete="new-password" />
            <PasswordField label="Confirmar nova senha" value={pwd2} onChange={setPwd2} autoComplete="new-password" />
          </>
        )}
        {step === 4 && <Notice tone="success" icon="check">Sua senha foi alterada neste aparelho.</Notice>}
        <div className="auth-actions">
          {step === 4 ? (
            <Button onClick={() => setMode("login")}>Voltar para entrar</Button>
          ) : (
            <Button type="submit">{step === 1 ? "Enviar código" : step === 2 ? "Verificar código" : "Alterar senha"}</Button>
          )}
        </div>
      </form>
      {step < 4 && (
        <p className="auth-switch">
          <button type="button" onClick={() => setMode("login")}>Voltar para entrar</button>
        </p>
      )}
    </>
  );
}
