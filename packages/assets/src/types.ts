// Khớp docs/assets/schema/asset-manifest.schema.json
export type AssetStatus = 'WIP' | 'READY' | 'APPROVED' | 'DEPRECATED';
export type AssetType = 'image' | 'atlas' | 'spritesheet' | 'model' | 'audio';
export type FileRole = 'main' | 'atlas_data' | 'tint_mask' | 'source_preview' | 'fallback';

export interface AssetFile { role: FileRole; path: string; bytes: number; sha256: string }

export interface AssetEntry {
  id: string;
  version: number;
  status: AssetStatus;
  type: AssetType;
  files: AssetFile[];
  meta?: Record<string, unknown>;
}

export interface Manifest { contractVersion: string; assets: AssetEntry[] }

export interface Frame { x: number; y: number; w: number; h: number }
