import type { Annotation } from '@/types'
import { LABELS, LABEL_COLORS } from '@/types'

const IMAGE_WIDTH = 8192
const IMAGE_HEIGHT = 6144
const ANNOTATION_COUNT = 1500

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function randomLabel(): string {
  return LABELS[randomInt(0, LABELS.length - 1)]
}

export function generateMockAnnotations(): Annotation[] {
  const annotations: Annotation[] = []

  for (let i = 0; i < ANNOTATION_COUNT; i++) {
    const label = randomLabel()
    const width = randomInt(30, 300)
    const height = randomInt(30, 300)
    const x = randomInt(0, IMAGE_WIDTH - width)
    const y = randomInt(0, IMAGE_HEIGHT - height)

    annotations.push({
      id: `ann-${i}`,
      x,
      y,
      width,
      height,
      label,
      color: LABEL_COLORS[label],
      info: {
        id: `ann-${i}`,
        label,
        position: { x, y, width, height },
        area: width * height
      }
    })
  }

  return annotations
}

export const MOCK_IMAGE_SIZE = {
  width: IMAGE_WIDTH,
  height: IMAGE_HEIGHT
}

export const MOCK_IMAGE_URL = `https://placehold.co/${IMAGE_WIDTH}x${IMAGE_HEIGHT}/1a1a2e/ffffff?text=Large+Mock+Image+(${IMAGE_WIDTH}x${IMAGE_HEIGHT})`
