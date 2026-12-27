import type { ToolCategory } from './types';

export const TOOL_ICONS: Record<string, string> = {
  'merge-pdf': '📑',
  'split-pdf': '✂️',
  'extract-pages': '📤',
  'remove-pages': '🗑️',
  'rotate-pdf': '🔄',
  'watermark-pdf': '💧',
  'page-numbers': '🔢',
  'jpg-to-pdf': '🖼️',
  'ipynb-to-pdf': '📓',
  'resize-image': '📐',
  'compress-image': '🪶',
  'pdf-to-jpg': '📸',
  'compress-pdf': '🗜️',
  'protect-pdf': '🔒',
  'unlock-pdf': '🔓',
  'word-to-pdf': '📝',
  'pdf-to-word': '📄',
  'ocr-pdf': '🔍',
};

export const CATEGORY_COLORS: Record<ToolCategory, string> = {
  Organize: '#e5322d',
  Edit: '#7c3aed',
  Convert: '#2563eb',
  Image: '#0d9488',
  Optimize: '#059669',
  Security: '#d97706',
};
