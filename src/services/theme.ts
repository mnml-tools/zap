import type { Theme } from '@mnml-tools/ui'
import { syncNativeTheme } from '@mnml-tools/ui/tauri'

export { modes } from '@mnml-tools/ui'
export type { Theme } from '@mnml-tools/ui'

const themeKey = 'zap.theme'
const listeners = new Set<() => void>()

function readTheme(): Theme {
  try {
    return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

let current = readTheme()

function applyTheme() {
  document.documentElement.dataset.theme = current
  syncNativeTheme(current)
  listeners.forEach((listener) => listener())
}

export const getTheme = () => current

export function subscribeTheme(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function setTheme(theme: Theme) {
  current = theme
  try {
    localStorage.setItem(themeKey, theme)
  } catch {
    // Apply the theme for this session when storage is unavailable.
  }

  applyTheme()
}

applyTheme()

window.addEventListener('storage', (event) => {
  if (event.key === themeKey || event.key === null) {
    current = readTheme()
    applyTheme()
  }
})
