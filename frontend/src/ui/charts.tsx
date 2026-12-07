import { useId, useState } from "react";
import type { CSSProperties } from "react";
import { fmtNum } from "../lib/format";
import { Button, DataTable, Icon } from "./index";

export interface SupplyDemandRow {
  crop: string;
  offer: number;
  demand: number;
}

function scaleFor(maxValue: number) {
  const step = maxValue <= 100 ? 25 : maxValue <= 200 ? 50 : 100;
  const max = Math.max(100, Math.ceil(maxValue / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= max; v += step) ticks.push(v);
  return { max, ticks };
}

export function supplyDemandSummary(rows: SupplyDemandRow[]): string {
  if (!rows.length) return "Sem dados para os filtros selecionados.";
  const short = rows.filter((r) => r.demand > r.offer).map((r) => r.crop);
  const surplus = rows.filter((r) => r.offer >= r.demand).map((r) => r.crop);
  const join = (l: string[]) =>
    l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`;
  const parts: string[] = [];
  if (short.length)
    parts.push(
      `A demanda ${short.length === 1 ? "de" : "das culturas"} ${join(short).toLowerCase()} está acima da oferta prevista.`,
    );
  if (surplus.length)
    parts.push(`${join(surplus)} ${surplus.length === 1 ? "apresenta" : "apresentam"} oferta superior à demanda.`);
  return parts.join(" ");
}

export function situationOf(offer: number, demand: number): string {
  if (demand > offer) return "Falta: demanda acima da oferta";
  if (offer > demand) return "Excesso: oferta acima da demanda";
  return "Equilibrado";
}

/** Gráfico de barras horizontais agrupadas: oferta (sólida) e demanda (listrada), sem sobreposição. */
export function SupplyDemandChart({
  data,
  title = "Oferta x demanda por cultura",
  period = "próximas semanas",
}: {
  data: SupplyDemandRow[];
  title?: string;
  period?: string;
}) {
  const uid = useId();
  const [showTable, setShowTable] = useState(false);
  const raw = Math.max(0, ...data.flatMap((d) => [d.offer, d.demand]));
  const { max, ticks } = scaleFor(raw);
  const descId = `${uid}-desc`;
  const sumId = `${uid}-sum`;
  const summary = supplyDemandSummary(data);
  const style = { "--sd-intervals": ticks.length - 1 } as CSSProperties;

  return (
    <div className="sd-block">
      <p id={descId} className="chart-desc">
        Comparação em toneladas entre a oferta cadastrada e a demanda prevista ({period}).
        Oferta é representada por barras sólidas. Demanda é representada por barras listradas.
      </p>

      <ul className="sd-legend" aria-label="Legenda do gráfico">
        <li>
          <i className="swatch offer" aria-hidden="true" /> Oferta (barra sólida)
        </li>
        <li>
          <i className="swatch demand" aria-hidden="true" /> Demanda (barra listrada)
        </li>
      </ul>

      {data.length === 0 ? (
        <p className="chart-empty">Nenhum dado para os filtros escolhidos.</p>
      ) : (
        <div
          className="sd-chart"
          style={style}
          role="img"
          aria-label={`${title}. ${data.map((d) => `${d.crop}: oferta ${d.offer} toneladas, demanda ${d.demand} toneladas`).join("; ")}.`}
          aria-describedby={`${descId} ${sumId}`}
        >
          {data.map((d) => (
            <div className="sd-group" key={d.crop}>
              <h3 className="sd-crop">{d.crop}</h3>
              {(
                [
                  ["Oferta", d.offer, "offer"],
                  ["Demanda", d.demand, "demand"],
                ] as const
              ).map(([label, value, kind]) => (
                <div className="sd-row" key={label}>
                  <span className="sd-label">{label}</span>
                  <div className="sd-track">
                    <i className={`sd-fill ${kind}`} style={{ width: `${(value / max) * 100}%` }} />
                    <b className="sd-value">{fmtNum(value)} t</b>
                  </div>
                </div>
              ))}
            </div>
          ))}
          <div className="sd-axis" aria-hidden="true">
            <div className="sd-ticks">
              {ticks.map((t, i) => (
                <span key={t} className={i % 2 === 1 && i !== ticks.length - 1 ? "tick tick-mid" : "tick"}>
                  <span>{t} t</span>
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="chart-summary" id={sumId}>
        <Icon name="chart" />
        <div>
          <strong>Resumo dos dados</strong>
          <p>{summary}</p>
        </div>
      </div>

      <Button kind="secondary" icon="table" onClick={() => setShowTable(!showTable)}>
        {showTable ? "Ocultar dados em tabela" : "Ver dados em tabela"}
      </Button>
      {showTable && (
        <div className="chart-table">
          <DataTable
            caption={`Dados equivalentes do gráfico ${title}`}
            rows={data}
            rowKey={(r) => r.crop}
            columns={[
              { header: "Cultura", primary: true, cell: (r) => r.crop },
              { header: "Oferta", cell: (r) => `${fmtNum(r.offer)} t` },
              { header: "Demanda", cell: (r) => `${fmtNum(r.demand)} t` },
              {
                header: "Diferença",
                cell: (r) => `${r.offer - r.demand > 0 ? "+" : ""}${fmtNum(r.offer - r.demand)} t`,
              },
              { header: "Situação", cell: (r) => situationOf(r.offer, r.demand) },
            ]}
          />
        </div>
      )}
    </div>
  );
}

/** Barras horizontais simples (uma série). Valores sempre em coluna própria, nunca cortados. */
export function HBarChart({
  rows,
  unit = "t",
  label,
}: {
  rows: { label: string; value: number }[];
  unit?: string;
  label: string;
}) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <ul className="hbar" aria-label={label}>
      {rows.map((r) => (
        <li key={r.label}>
          <span className="hbar-label">{r.label}</span>
          <span className="hbar-track">
            <i style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <b className="hbar-value">
            {fmtNum(r.value)} {unit}
          </b>
        </li>
      ))}
    </ul>
  );
}

const DONUT_COLORS = ["#1f6a48", "#c58a12", "#5aa583", "#6d7f76"];

export function Donut({
  rows,
  total,
  unitLabel = "toneladas",
  description,
  conclusion,
}: {
  rows: { label: string; value: number }[];
  total: number;
  unitLabel?: string;
  description: string;
  conclusion: string;
}) {
  const uid = useId();
  const [showTable, setShowTable] = useState(false);
  let acc = 0;
  const stops = rows.map((r, i) => {
    const from = acc;
    acc += total ? (r.value / total) * 100 : 0;
    return `${DONUT_COLORS[i % DONUT_COLORS.length]} ${from}% ${acc}%`;
  });
  const bg = total ? `conic-gradient(${stops.join(", ")})` : "var(--line)";
  return (
    <div className="donut-block">
      <p id={`${uid}-d`} className="chart-desc">
        {description}
      </p>
      <div className="donut-wrap" role="img" aria-label={description} aria-describedby={`${uid}-s`}>
        <div className="donut" style={{ background: bg }}>
          <span>
            <strong>{fmtNum(total)}</strong>
            {unitLabel}
          </span>
        </div>
        <ul className="donut-legend">
          {rows.map((r, i) => (
            <li key={r.label}>
              <i style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} aria-hidden="true" />
              <span>{r.label}</span>
              <b>{total ? Math.round((r.value / total) * 100) : 0}%</b>
            </li>
          ))}
        </ul>
      </div>
      <div className="chart-summary" id={`${uid}-s`}>
        <Icon name="chart" />
        <div>
          <strong>Resumo dos dados</strong>
          <p>{conclusion}</p>
        </div>
      </div>
      <Button kind="secondary" icon="table" onClick={() => setShowTable(!showTable)}>
        {showTable ? "Ocultar dados em tabela" : "Ver dados em tabela"}
      </Button>
      {showTable && (
        <div className="chart-table">
          <DataTable
            caption="Produção prevista por cultura"
            rows={rows}
            rowKey={(r) => r.label}
            columns={[
              { header: "Cultura", primary: true, cell: (r) => r.label },
              { header: "Quantidade", cell: (r) => `${fmtNum(r.value)} t` },
              { header: "Participação", cell: (r) => `${total ? Math.round((r.value / total) * 100) : 0}%` },
            ]}
          />
        </div>
      )}
    </div>
  );
}
