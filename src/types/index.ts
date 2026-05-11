export interface Annotation {
  id: string
  x: number
  y: number
  width: number
  height: number
  label: string
  color: string
  info: {
    id: string
    label: string
    position: { x: number; y: number; width: number; height: number }
    area: number
  }
}

export interface Viewport {
  scale: number
  offsetX: number
  offsetY: number
  imageWidth: number
  imageHeight: number
}

export interface FilterState {
  visibleLabels: Set<string>
  hiddenLabels: Set<string>
}

export interface QuadtreeNode {
  x: number
  y: number
  width: number
  height: number
  annotations: Annotation[]
  children: QuadtreeNode[] | null
}

export const LABEL_COLORS: Record<string, string> = {
  'person': '#3B82F6',
  'car': '#10B981',
  'building': '#F59E0B',
  'tree': '#8B5CF6',
  'vehicle': '#EC4899',
  'road': '#6B7280',
}

export const LABELS = Object.keys(LABEL_COLORS)
