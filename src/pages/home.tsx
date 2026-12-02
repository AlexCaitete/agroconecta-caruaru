import { useState } from "react";
import { heroPhoto } from "../data/assets";
import { Button, Icon, Logo } from "../ui";

export function Home({ goAuth }: { goAuth: (mode: "login" | "register") => void }) {
  const [menu, setMenu] = useState(false);
  const scroll = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  return (
    <div className="public">
      <a className="skip-link" href="#conteudo-principal">
        Pular para o conteúdo principal
      </a>
      <header className="public-header">
        <Logo onClick={() => scroll("inicio")} />
        <nav className={menu ? "open" : ""} aria-label="Navegação principal">
          <button onClick={() => scroll("inicio")}>Início</button>
          <button onClick={() => scroll("beneficios")}>Benefícios</button>
          <button onClick={() => scroll("como")}>Como funciona</button>
          <button onClick={() => scroll("acessibilidade")}>Acessibilidade</button>
          <button onClick={() => goAuth("login")}>Entrar</button>
          <Button onClick={() => goAuth("register")}>Criar conta</Button>
        </nav>
        <button className="menu-trigger" onClick={() => setMenu(!menu)} aria-label="Abrir menu">
          <Icon name={menu ? "close" : "menu"} />
        </button>
      </header>

      <main id="conteudo-principal">
        <section className="hero" id="inicio">
          <div className="hero-copy">
            <span className="eyebrow">Agricultura familiar de Caruaru</span>
            <h1>Do campo à mesa, conectamos oportunidades</h1>
            <p>
              Planeje colheitas, encontre parceiros e tome decisões melhores. Uma rede feita para
              produtores, compradores e assistência técnica do Agreste.
            </p>
            <div className="button-row">
              <Button onClick={() => goAuth("register")} icon="arrow">
                Começar agora
              </Button>
              <Button kind="secondary" onClick={() => scroll("como")}>
                Conhecer a plataforma
              </Button>
            </div>
            <div className="trust-line">
              <span>
                <Icon name="shield" /> Dados protegidos
              </span>
              <span>
                <Icon name="wifi" /> Funciona offline
              </span>
            </div>
          </div>
          <figure className="hero-visual">
            <img
              src={heroPhoto}
              alt="Agricultor segurando uma colheita de raízes frescas no campo"
            />
            <figcaption>
              <span className="live-dot"></span> Produção local conectada
            </figcaption>
          </figure>
        </section>

        <section className="metrics" aria-label="Indicadores da plataforma">
          {[
            ["480+", "produtores conectados"],
            ["1.280 t", "volume mapeado"],
            ["23", "comunidades atendidas"],
            ["860+", "conexões realizadas"],
          ].map(([n, l]) => (
            <div key={l}>
              <strong>{n}</strong>
              <span>{l}</span>
            </div>
          ))}
        </section>

        <section className="section" id="beneficios">
          <div className="section-heading">
            <span className="eyebrow">Uma rede para todos</span>
            <h2>Quem cresce com a AgroConecta</h2>
            <p>Informação clara e ferramentas adequadas para cada papel na cadeia produtiva.</p>
          </div>
          <div className="profile-grid">
            {[
              [
                "leaf",
                "Produtor",
                "Organize suas safras, encontre compradores e compartilhe transporte.",
              ],
              ["box", "Comprador", "Encontre produção local confiável e planeje compras futuras."],
              [
                "chart",
                "Técnico ATER",
                "Acompanhe o território e oriente decisões com dados regionais.",
              ],
            ].map(([i, t, d]) => (
              <article className="profile-card" key={t}>
                <span className="icon-tile">
                  <Icon name={i} size={26} />
                </span>
                <h3>{t}</h3>
                <p>{d}</p>
                <button onClick={() => goAuth("register")}>
                  Criar perfil <Icon name="arrow" size={16} />
                </button>
              </article>
            ))}
          </div>
        </section>

        <section className="benefit-band">
          <div>
            <span className="eyebrow">Inteligência que chega ao campo</span>
            <h2>Menos incerteza. Mais organização.</h2>
          </div>
          <div className="benefit-list">
            {[
              "Prever e organizar colheitas",
              "Encontrar oferta e demanda compatíveis",
              "Compartilhar transporte",
              "Receber alertas importantes",
              "Acompanhar indicadores regionais",
            ].map((x, i) => (
              <div key={x}>
                <span>0{i + 1}</span>
                <p>{x}</p>
                <Icon name="check" />
              </div>
            ))}
          </div>
        </section>

        <section className="section" id="como">
          <div className="section-heading">
            <span className="eyebrow">Simples de começar</span>
            <h2>Como funciona</h2>
          </div>
          <div className="steps">
            {[
              ["01", "Crie seu perfil", "Conte quem você é e onde atua."],
              ["02", "Cadastre ou busque", "Registre uma safra ou publique sua necessidade."],
              ["03", "Conecte e negocie", "Converse diretamente, sem intermediários."],
            ].map(([n, t, d]) => (
              <article key={n}>
                <b>{n}</b>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="access-band" id="acessibilidade">
          <div>
            <span className="aa-mark">Aa</span>
          </div>
          <div>
            <span className="eyebrow">Acesso para todas as pessoas</span>
            <h2>Uma plataforma que respeita seu jeito de usar</h2>
            <p>
              Textos legíveis, navegação por teclado, leitura em áudio, alto contraste e uma
              interface simplificada.
            </p>
          </div>
          <Button kind="secondary" onClick={() => goAuth("login")}>
            Conhecer recursos
          </Button>
        </section>

        <section className="final-cta">
          <div>
            <h2>Vamos fortalecer a agricultura de Caruaru?</h2>
            <p>Crie sua conta gratuitamente e faça parte desta rede.</p>
          </div>
          <Button onClick={() => goAuth("register")}>Criar minha conta</Button>
        </section>
      </main>
      <footer>
        <Logo light />
        <p>Conectando o campo às oportunidades em Caruaru, Pernambuco.</p>
        <div>
          <a href="#beneficios">Sobre</a>
          <a href="#acessibilidade">Acessibilidade</a>
          <button onClick={() => goAuth("login")}>Privacidade e LGPD</button>
        </div>
        <small>Protótipo acadêmico — dados demonstrativos.</small>
      </footer>
    </div>
  );
}
