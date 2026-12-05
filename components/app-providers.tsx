'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { flushSync } from 'react-dom'
import { ThemeProvider as NextThemeProvider } from 'next-themes'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import type { ThemeMode } from '@astryxdesign/core/theme'
import { Providers } from '@/app/providers'
import { themeCatalog, type ThemeName } from '@/app/theme-catalog'

interface ThemeSettings {
  themeName: ThemeName
  setThemeName: (name: ThemeName) => void
  mode: ThemeMode
  setMode: (mode: ThemeMode) => void
}

const ThemeSettingsContext = createContext<ThemeSettings | null>(null)

const MODE_STORAGE_KEY = 'mercado.themeMode'
const TRANSITION_CLASS = 'theme-transition'
const TRANSITION_MS = 450
const modeListeners = new Set<() => void>()

function isThemeMode(value: string | null): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'system'
}

function subscribeMode(listener: () => void) {
  modeListeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    modeListeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function readStoredMode(): ThemeMode {
  try {
    const raw = window.localStorage.getItem(MODE_STORAGE_KEY)
    return isThemeMode(raw) ? raw : 'system'
  } catch {
    return 'system'
  }
}

function writeStoredMode(mode: ThemeMode) {
  try {
    window.localStorage.setItem(MODE_STORAGE_KEY, mode)
  } catch {
    // Ignore storage failures in restricted contexts.
  }
  modeListeners.forEach((listener) => listener())
}

function getFocusedCenter() {
  const focused = document.activeElement
  if (focused instanceof HTMLElement && focused !== document.body) {
    const rect = focused.getBoundingClientRect()
    return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
  }
  return { x: window.innerWidth / 2, y: window.innerHeight }
}

export function useThemeSettings() {
  const value = useContext(ThemeSettingsContext)
  if (value == null) {
    throw new Error('useThemeSettings must be used inside AppProviders')
  }
  return value
}

export function AppProviders({ children }: { children: ReactNode }) {
  const mode = useSyncExternalStore(subscribeMode, readStoredMode, () => 'system' as ThemeMode)
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const resolvedMode = mode === 'system' ? (prefersDark ? 'dark' : 'light') : mode
  const themeName: ThemeName = 'neutral'
  const transitionTimer = useRef<number | undefined>(undefined)
  const lastPointer = useRef<{ x: number; y: number } | null>(null)

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      lastPointer.current = { x: event.clientX, y: event.clientY }
    }
    function handleKeyDown() {
      lastPointer.current = null
    }
    window.addEventListener('pointerdown', handlePointerDown, true)
    window.addEventListener('keydown', handleKeyDown, true)
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown, true)
      window.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [])

  const animateChange = useCallback((update: () => void) => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      update()
      return
    }
    if (typeof document.startViewTransition === 'function') {
      const origin = lastPointer.current ?? getFocusedCenter()
      const transition = document.startViewTransition(() => flushSync(update))
      transition.ready
        .then(() => {
          const radius = Math.hypot(
            Math.max(origin.x, window.innerWidth - origin.x),
            Math.max(origin.y, window.innerHeight - origin.y),
          )
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${origin.x}px ${origin.y}px)`,
                `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
              ],
            },
            {
              duration: 720,
              easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          )
        })
        .catch(() => {})
      return
    }
    const root = document.documentElement
    root.classList.add(TRANSITION_CLASS)
    window.clearTimeout(transitionTimer.current)
    transitionTimer.current = window.setTimeout(
      () => root.classList.remove(TRANSITION_CLASS),
      TRANSITION_MS,
    )
    update()
  }, [])

  const setThemeName = useCallback((_name: ThemeName) => {
    // Only the neutral theme is registered in themeCatalog.
  }, [])

  const setMode = useCallback(
    (next: ThemeMode) => animateChange(() => writeStoredMode(next)),
    [animateChange],
  )

  const settings = useMemo(
    () => ({ themeName, setThemeName, mode, setMode }),
    [themeName, setThemeName, mode, setMode],
  )

  return (
    <ThemeSettingsContext.Provider value={settings}>
      <NextThemeProvider attribute="class" forcedTheme={resolvedMode} enableSystem={false}>
        <Providers theme={themeCatalog[themeName]} mode={mode}>
          {children}
        </Providers>
      </NextThemeProvider>
    </ThemeSettingsContext.Provider>
  )
}
