import type { CuttingSettings, OptimizationInput, OptimizationResult, Plan, StockGrain, PieceGrain } from '../engine/types';

export type StockStatus = 'active' | 'excluded';

export interface StockItemDto {
  id: number;
  kind: 'sheet' | 'offcut';
  name: string;
  formatName: string | null;
  width: number;
  height: number;
  quantity: number;
  unitCost: number | null;
  gsm: number | null;
  color: string | null;
  finish: string | null;
  notes: string | null;
  allowRotation: boolean;
  grain: StockGrain;
  materialKey: string;
  status: StockStatus;
  sourceJobId: number | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export type StockInput = Omit<StockItemDto, 'id' | 'materialKey' | 'version' | 'createdAt' | 'updatedAt' | 'sourceJobId'>;

export interface CustomPaperDto {
  id: number;
  name: string;
  width: number;
  height: number;
}

export interface OrderLineDto {
  id?: number;
  name: string;
  width: number;
  height: number;
  quantity: number;
  notes: string | null;
  allowRotation: boolean;
  /** Material key of the stock this product must be cut from; null = any material. */
  materialKey: string | null;
  grain: PieceGrain;
  minWidth: number | null;
  minHeight: number | null;
  /** Preview image of the product, imported from its artwork file (see /api/artworks); null = none. */
  artworkId: string | null;
}

export interface ArtworkDto {
  id: string;
  /** Image data URL (PNG/WebP thumbnail). */
  data: string;
}

export interface OrderDraftDto {
  key: string;
  name: string;
  notes: string;
  lines: Array<Omit<OrderLineDto, 'width' | 'height' | 'quantity' | 'notes'> & { key: string; width: number | null; height: number | null; quantity: number | null; notes: string }>;
  settings: CuttingSettings;
  skipped: number[];
}

export interface OrderDto {
  draft?: OrderDraftDto;
  id: number;
  name: string;
  notes: string | null;
  status: 'draft' | 'completed';
  createdAt: string;
  updatedAt: string;
  lines: OrderLineDto[];
}

export interface OrderInput {
  draft?: OrderDraftDto;
  name: string;
  notes: string | null;
  lines: OrderLineDto[];
}

export interface OptimizeRequest {
  orderId: number | null;
  lines: OrderLineDto[];
  settings: CuttingSettings;
  /** Inventory items to calculate with; all usable ones when left out. */
  stockIds?: number[];
}

/** What an import added; `skipped` records were already here. */
export interface ImportSummary {
  stock: number;
  orders: number;
  jobs: number;
  skipped: number;
}

/** Everything in the database, as one file. */
export interface BackupDto {
  app: 'giyotin';
  version: number;
  exportedAt: string;
  tables: Record<string, Array<Record<string, unknown>>>;
}

export interface RunDto {
  id: string;
  createdAt: string;
  orderId: number | null;
  orderName: string;
  settings: CuttingSettings;
  input: OptimizationInput;
  result: OptimizationResult;
  confirmedJobId: number | null;
}

export interface ConfirmRequest {
  planId: string;
  /** Offcut ids (`sheetIndex:leafIndex`) to add to the inventory right away. */
  approvedOffcuts: string[];
}

export interface JobOffcutDto {
  id: number;
  sheetIndex: number;
  width: number;
  height: number;
  quantity: number;
  status: 'pending' | 'added' | 'discarded';
  stockItemId: number | null;
  notes: string | null;
}

export interface JobDto {
  id: number;
  orderId: number | null;
  orderName: string;
  createdAt: string;
  settings: CuttingSettings;
  input: OptimizationInput;
  plan: Plan;
  offcuts: JobOffcutDto[];
}

export interface JobSummaryDto {
  id: number;
  orderName: string;
  createdAt: string;
  sheetCount: number;
  utilization: number;
  pieceArea: number;
  stockArea: number;
  wasteArea: number;
  offcutArea: number;
  cuts: number;
  cost: number | null;
  fulfilled: boolean;
}

export interface SettingsProfileDto {
  id: number;
  name: string;
  settings: CuttingSettings;
  updatedAt: string;
}

/** The guillotine the shop cuts on; entered once and applied to every job. */
export interface PrintMachineDto {
  name: string;
  margins: import('../engine/types').EdgeMargins;
}

export interface MachineDto {
  name: string | null;
  /** Longest cut the blade can make, mm. */
  bladeLength: number;
}

export interface ApiError {
  message: string;
}

export const normalizeKeyPart = (v: string | number | null | undefined): string =>
  v === null || v === undefined ? '' : String(v).trim().toLocaleLowerCase('tr-TR');

/** A name consisting solely of a sheet format is not a material name. */
export const isFormatOnlyName = (name: string): boolean =>
  /^\s*\d+(?:[.,]\d+)?\s*(?:mm|cm)?\s*[x×*]\s*\d+(?:[.,]\d+)?\s*(?:mm|cm)?\s*$/i.test(name);

export const canonicalMaterialKey = (key: string): string => {
  const parts = key.split('|');
  if (parts.length === 4 && isFormatOnlyName(parts[0]!)) parts[0] = '';
  return parts.join('|');
};

/** Stock items with the same key are the same material (never mixed otherwise). */
export const materialKeyOf = (s: { name: string; gsm: number | null; color: string | null; finish: string | null }): string =>
  canonicalMaterialKey([normalizeKeyPart(s.name), normalizeKeyPart(s.gsm), normalizeKeyPart(s.color), normalizeKeyPart(s.finish)].join('|'));

export const materialLabelOf = (s: { name: string; gsm: number | null; color: string | null; finish: string | null }): string =>
  [isFormatOnlyName(s.name) ? null : s.name, s.gsm ? `${s.gsm} gr` : null, s.color, s.finish].filter(Boolean).join(' · ') || 'Belirtilmemiş kağıt';
