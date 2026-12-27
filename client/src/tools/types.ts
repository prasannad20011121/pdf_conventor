import type { ComponentType } from 'react';

export interface ToolOptionsProps {
  files: File[];
  options: Record<string, string>;
  setOptions: (options: Record<string, string>) => void;
}

export interface ToolOptionChoice {
  value: string;
  label: string;
}

export interface ToolOption {
  name: string;
  label: string;
  type: 'text' | 'number' | 'select';
  default: string;
  choices?: ToolOptionChoice[];
  placeholder?: string;
  help?: string;
}

export interface InputFile {
  name: string;
  data: Uint8Array;
}

export interface ToolResult {
  data: Uint8Array;
  filename: string;
  mimeType: string;
}

export type BrowserRunner = (
  files: InputFile[],
  options: Record<string, string>,
) => Promise<ToolResult>;

export type ToolCategory = 'Organize' | 'Edit' | 'Convert' | 'Image' | 'Optimize' | 'Security';

export interface ToolDefinition {
  id: string;
  name: string;
  description: string;
  category: ToolCategory;
  /** value for the file input's `accept` attribute */
  accept: string;
  multiple: boolean;
  minFiles?: number;
  options?: ToolOption[];
  /** seed values when a custom OptionsComponent replaces the generic fields */
  defaultOptions?: Record<string, string>;
  /** custom options UI; rendered instead of the generic `options` fields */
  OptionsComponent?: ComponentType<ToolOptionsProps>;
  /** 'browser' runs locally via `loadRunner`; 'server' POSTs to /api/convert/:id */
  tier: 'browser' | 'server';
  /** lazy so pdf-lib/jszip only download when a tool is actually used */
  loadRunner?: () => Promise<BrowserRunner>;
  comingSoon?: boolean;
}
