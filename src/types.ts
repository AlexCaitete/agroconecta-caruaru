export type Role = "produtor" | "comprador" | "ater";

export type Page =
  // comuns
  | "dashboard"
  | "alertas"
  | "logistica"
  | "perfil"
  | "configuracoes"
  | "privacidade"
  | "acessibilidade"
  | "teclado"
  | "formulario-erros"
  | "offline"
  // produtor
  | "safras"
  | "safra"
  | "plantio"
  | "oportunidades"
  | "oportunidade"
  | "chamadas"
  // comprador
  | "demandas"
  | "demanda"
  | "demanda-nova"
  | "produtores"
  | "produtor"
  | "futuras"
  | "negociacoes"
  // ater
  | "acompanhados"
  | "acompanhado"
  | "visita"
  | "safras-producao"
  | "oferta-demanda"
  | "regionais"
  | "emitir"
  | "relatorios"
  | "comunidades";

/** Navegação interna: página + identificador opcional do item aberto. */
export type Go = (page: Page, id?: string) => void;

export type TextScale = "small" | "default" | "large";
export type ReadingState = "idle" | "playing" | "paused";
export type AccessPrefs = {
  textScale: TextScale;
  contrast: boolean;
  simple: boolean;
  reducedMotion: boolean;
  highlightLinks: boolean;
  speed: number;
};

export const defaultAccessPrefs: AccessPrefs = {
  textScale: "default",
  contrast: false,
  simple: false,
  reducedMotion: false,
  highlightLinks: false,
  speed: 1,
};

export type Unit = "kg" | "t" | "maços" | "unidades";

export type CropStatus = "Ativa" | "Prazo próximo" | "Pronta para colher" | "Finalizada";
export interface Crop {
  id: string;
  culture: string;
  variety: string;
  status: CropStatus;
  location: string;
  community: string;
  quantity: number;
  unit: Unit;
  harvestDate: string;
  plantDate: string;
  area: number;
  areaUnit: "ha" | "tarefa";
  progress: number;
  system: string;
  reference?: string;
}

export interface Opportunity {
  id: string;
  title: string;
  buyer: string;
  culture: string;
  quantity: number;
  unit: Unit;
  deadline: string;
  frequency?: string;
  distanceKm: number;
  transport: string;
  place: string;
  match: number;
  requirements: string[];
  kind: "Comercial" | "PAA" | "PNAE";
}

export interface PublicCall {
  id: string;
  type: "PNAE" | "PAA" | "Edital local";
  title: string;
  organ: string;
  deadline: string;
  documents: string[];
  items: string[];
  description: string;
}

export type DemandStatus = "Rascunho" | "Ativa" | "Em negociação" | "Concluída" | "Encerrada";
export interface Demand {
  id: string;
  product: string;
  quantity: number;
  unit: Unit;
  deadline: string;
  delivery: string;
  transport: string;
  kind: "Comercial" | "PAA" | "PNAE";
  requirements: string;
  status: DemandStatus;
  interested: number;
  createdAt: string;
}

export interface ProducerCrop {
  culture: string;
  quantity: string;
  window: string;
}
export interface CompatibleProducer {
  id: string;
  name: string;
  community: string;
  crops: string[];
  volumeT: number;
  match: number;
  associates: number;
  distanceKm: number;
  transport: string;
  practices: string;
  harvests: ProducerCrop[];
}

export interface FutureHarvest {
  id: string;
  culture: string;
  producerId: string;
  community: string;
  volumeT: number;
  start: string;
  end: string;
  note: string;
}

export type NegotiationStatus =
  | "Aguardando resposta"
  | "Em conversa"
  | "Contato autorizado"
  | "Concluída"
  | "Cancelada";
export interface Negotiation {
  id: string;
  producerId: string;
  demandId?: string;
  product: string;
  volume: string;
  status: NegotiationStatus;
  updatedAt: string;
  note: string;
}

export interface BuyerResponse {
  id: string;
  producerId: string;
  demandId: string;
  text: string;
  time: string;
  read: boolean;
}

export interface DemandLink {
  id: string;
  demandId: string;
  producerId: string;
  harvestId?: string;
  createdAt: string;
}

export interface PlatformAlert {
  id: string;
  role: "produtor" | "comprador";
  category: string;
  priority: "Alta" | "Média" | "Baixa";
  title: string;
  time: string;
  text: string;
  actionLabel: string;
  actionPage: Page;
  actionId?: string;
}

export interface Route {
  id: string;
  date: string;
  time: string;
  origin: string;
  destination: string;
  vehicle: string;
  freeKg: number;
  group: number;
}
export interface RouteRequest {
  id: string;
  routeId: string;
  role: Role;
  cargo: string;
  demandId?: string;
  createdAt: string;
}
export interface HistoryItem {
  id: string;
  role: "produtor" | "comprador";
  date: string;
  place: string;
  cargo: string;
  status: string;
}

export type AlertCategory =
  | "Risco hídrico"
  | "Calor"
  | "Excesso de chuva"
  | "Pragas"
  | "Colheita concentrada"
  | "Baixa demanda"
  | "Oportunidade"
  | "Logística";
export type AlertPriority = "Alta" | "Média" | "Baixa";
export interface RegionalAlert {
  id: string;
  category: AlertCategory;
  priority: AlertPriority;
  title: string;
  regions: string;
  affected: number;
  text: string;
  guidance: string;
  date: string;
  status: "Novo" | "Acompanhado" | "Arquivado";
  channels?: string[];
  crops?: string;
}

export interface TrackedProducer {
  id: string;
  name: string;
  community: string;
  crops: string[];
  plantings: { crop: string; areaHa: number; volumeT: number; harvest: string; stage: string }[];
  risk: "Baixo" | "Médio" | "Alto";
  situation: "Em dia" | "Visita pendente" | "Atenção";
  lastVisit: string;
  history: { month: string; volumeT: number }[];
  assistance: { date: string; type: string; note: string }[];
  risks: string[];
  alerts: string[];
  opportunities: string[];
  logistics: string;
  guidance: string[];
  priority: AlertPriority;
}

export interface Visit {
  id: string;
  producerId: string;
  producerName: string;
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

export interface TerritoryRow {
  community: string;
  crop: string;
  producers: number;
  volumeT: number;
  harvest: string;
  status: "Em desenvolvimento" | "Colheita próxima" | "Em colheita";
}
export interface CommunityInfo {
  name: string;
  region: "Zona Norte" | "Zona Leste" | "Zona Sul";
  producers: number;
  risk: "Baixo" | "Médio" | "Alto";
  description: string;
  associations: string;
}

export interface ActivityItem {
  id: string;
  time: string;
  text: string;
}

export interface Account {
  name: string;
  email: string;
  password: string;
  role: Role;
  organization?: string;
}
export interface Session {
  role: Role;
  name: string;
  email: string;
}

export interface Profile {
  name: string;
  phone: string;
  organization: string;
  community: string;
  about: string;
}

export type OppFlags = { saved?: boolean; interest?: boolean; contact?: boolean };
