import type { FilterState, Viewport } from '@/types'
import { LABELS } from '@/types'

const STORAGE_KEY = 'annotation-app-state'

interface StoredState {
  filterState: {
    visibleLabels: string[]
    hiddenLabels: string[]
  }
  viewport?: {
    scale: number
    offsetX: number
    offsetY: number
  }
}

export function loadFilterState(): FilterState {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed: StoredState = JSON.parse(stored)
      return {
        visibleLabels: new Set(parsed.filterState.visibleLabels || LABELS),
        hiddenLabels: new Set(parsed.filterState.hiddenLabels || [])
      }
    }
  } catch (e) {
    console.warn('Failed to load filter state from localStorage:', e)
  }

  return {
    visibleLabels: new Set(LABELS),
    hiddenLabels: new Set()
  }
}

export function saveFilterState(filterState: FilterState): void {
  try {
    const state: StoredState = {
      filterState: {
        visibleLabels: Array.from(filterState.visibleLabels),
        hiddenLabels: Array.from(filterState.hiddenLabels)
      }
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('Failed to save filter state to localStorage:', e)
  }
}

export function loadViewport(): Viewport | null {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed: StoredState = JSON.parse(stored)
      if (parsed.viewport) {
        return {
          scale: parsed.viewport.scale,
          offsetX: parsed.viewport.offsetX,
          offsetY: parsed.viewport.offsetY,
          imageWidth: 0,
          imageHeight: 0
        }
      }
    }
  } catch (e) {
    console.warn('Failed to load viewport from localStorage:', e)
  }
  return null
}

export function saveViewport(viewport: Viewport): void {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    const state: StoredState = stored ? JSON.parse(stored) : {
      filterState: { visibleLabels: LABELS, hiddenLabels: [] }
    }
    state.viewport = {
      scale: viewport.scale,
      offsetX: viewport.offsetX,
      offsetY: viewport.offsetY
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch (e) {
    console.warn('Failed to save viewport to localStorage:', e)
  }
}
