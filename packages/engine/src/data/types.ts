import type { Dimension } from "../dimension.js";

export interface LocalizedText {
  readonly pt: string;
  readonly en: string;
}

/** Fonte do fator. Todas as fontes são públicas e verificáveis. */
export type SourceRef =
  | "SI" // Brochura SI (BIPM, 9.ª ed.): unidades SI e prefixos — exato
  | "SI-ACCEPTED" // Unidades aceites para uso com o SI (Tabela 8 da Brochura SI) — exato
  | "NIST-811" // NIST SP 811 (2008), Anexo B — fator definido ou derivado de definições exatas
  | "CGPM-1901" // Aceleração normal da gravidade gₙ = 9,806 65 m/s² (3.ª CGPM) — exato
  | "IT-1956" // Tabela Internacional de Vapor (caloria IT, BTU IT) — exato por definição
  | "INTL-1959" // Acordo internacional de jarda e libra (1959) — exato
  | "UK-1985" // Weights and Measures Act 1985 (galão imperial) — exato
  | "CONVENTION"; // Definição convencional explícita, documentada na nota da unidade

export interface UnitDef {
  /** ID global estável, em inglês: "<kind>.<código>". Nunca muda depois de publicado. */
  readonly id: string;
  /** Símbolo normalizado (ISO 80000 / SI quando existe). */
  readonly symbol: string;
  readonly name: LocalizedText;
  /** Expressão do fator para a unidade SI da grandeza (ver parseFactor). */
  readonly factor: string;
  /** Deslocamento afim, em unidade SI (só temperaturas). si = valor × fator + offset. */
  readonly offset?: string;
  /** Referência de pressão, quando a unidade a fixa (psia, psig…). */
  readonly pressureRef?: "abs" | "gauge";
  readonly source: SourceRef;
  /** Sinónimos para pesquisa (sem acentos não é preciso: a pesquisa normaliza). */
  readonly aliases?: readonly string[];
  /** Condição ou nota mostrada ao utilizador. */
  readonly note?: LocalizedText;
}

export interface KindDef {
  /** ID da grandeza em inglês. */
  readonly id: string;
  readonly name: LocalizedText;
  readonly dimension: Dimension;
  /** Unidade SI coerente (fator 1, sem offset). */
  readonly siUnit: string;
  /** Temperatura termodinâmica: valores abaixo de 0 K são rejeitados. */
  readonly absoluteTemperature?: boolean;
  /** Grandeza de pressão: controla absoluta/relativa. */
  readonly pressure?: boolean;
  /** Grandeza que não pode ser negativa (massa, área, volume…). */
  readonly nonNegative?: boolean;
  readonly aliases?: readonly string[];
  readonly note?: LocalizedText;
  readonly units: readonly UnitDef[];
}

export interface GroupDef {
  readonly id: string;
  readonly name: LocalizedText;
  /** Grandezas do grupo (a eletricidade, por ex., tem várias). */
  readonly kinds: readonly KindDef[];
}
