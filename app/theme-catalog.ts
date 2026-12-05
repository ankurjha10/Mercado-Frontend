import type { DefinedTheme } from '@astryxdesign/core/theme'
import { neutralTheme } from '@astryxdesign/theme-neutral/built'

export const themeCatalog = {
  neutral: neutralTheme,
} satisfies Record<string, DefinedTheme>

export type ThemeName = keyof typeof themeCatalog

export function formatThemeName(name: string) {
  return name[0].toUpperCase() + name.slice(1)
}
