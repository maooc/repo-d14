import type { Annotation, QuadtreeNode, Viewport } from '@/types'

const MAX_OBJECTS_PER_NODE = 10
const MAX_LEVELS = 6

function rectIntersects(
  x1: number, y1: number, w1: number, h1: number,
  x2: number, y2: number, w2: number, h2: number
): boolean {
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2
}

function pointInRect(px: number, py: number, rx: number, ry: number, rw: number, rh: number): boolean {
  return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh
}

export class Quadtree {
  private root: QuadtreeNode

  constructor(x: number, y: number, width: number, height: number) {
    this.root = this.createNode(x, y, width, height, 0)
  }

  private createNode(x: number, y: number, width: number, height: number, level: number): QuadtreeNode {
    return {
      x,
      y,
      width,
      height,
      annotations: [],
      children: level < MAX_LEVELS ? null : []
    }
  }

  private split(node: QuadtreeNode, level: number): void {
    const subWidth = node.width / 2
    const subHeight = node.height / 2
    const x = node.x
    const y = node.y

    node.children = [
      this.createNode(x + subWidth, y, subWidth, subHeight, level + 1),
      this.createNode(x, y, subWidth, subHeight, level + 1),
      this.createNode(x, y + subHeight, subWidth, subHeight, level + 1),
      this.createNode(x + subWidth, y + subHeight, subWidth, subHeight, level + 1)
    ]

    for (const annotation of node.annotations) {
      this.insertIntoChildren(node, annotation, level)
    }
    node.annotations = []
  }

  private insertIntoChildren(node: QuadtreeNode, annotation: Annotation, level: number): void {
    if (!node.children) return

    for (const child of node.children) {
      if (rectIntersects(
        annotation.x, annotation.y, annotation.width, annotation.height,
        child.x, child.y, child.width, child.height
      )) {
        this.insertIntoNode(child, annotation, level + 1)
      }
    }
  }

  private insertIntoNode(node: QuadtreeNode, annotation: Annotation, level: number): void {
    if (node.children) {
      this.insertIntoChildren(node, annotation, level)
      return
    }

    node.annotations.push(annotation)

    if (node.annotations.length > MAX_OBJECTS_PER_NODE && level < MAX_LEVELS) {
      this.split(node, level)
    }
  }

  insert(annotation: Annotation): void {
    this.insertIntoNode(this.root, annotation, 0)
  }

  insertAll(annotations: Annotation[]): void {
    for (const annotation of annotations) {
      this.insert(annotation)
    }
  }

  private queryNode(node: QuadtreeNode, x: number, y: number, width: number, height: number, seenIds: Set<string>, results: Annotation[]): void {
    if (!rectIntersects(node.x, node.y, node.width, node.height, x, y, width, height)) {
      return
    }

    for (const annotation of node.annotations) {
      if (!seenIds.has(annotation.id) && rectIntersects(
        annotation.x, annotation.y, annotation.width, annotation.height,
        x, y, width, height
      )) {
        seenIds.add(annotation.id)
        results.push(annotation)
      }
    }

    if (node.children) {
      for (const child of node.children) {
        this.queryNode(child, x, y, width, height, seenIds, results)
      }
    }
  }

  query(x: number, y: number, width: number, height: number): Annotation[] {
    const results: Annotation[] = []
    const seenIds = new Set<string>()
    this.queryNode(this.root, x, y, width, height, seenIds, results)
    return results
  }

  private queryPointNode(node: QuadtreeNode, px: number, py: number, seenIds: Set<string>, results: Annotation[]): void {
    if (!pointInRect(px, py, node.x, node.y, node.width, node.height)) {
      return
    }

    for (const annotation of node.annotations) {
      if (!seenIds.has(annotation.id) && pointInRect(px, py, annotation.x, annotation.y, annotation.width, annotation.height)) {
        seenIds.add(annotation.id)
        results.push(annotation)
      }
    }

    if (node.children) {
      for (const child of node.children) {
        this.queryPointNode(child, px, py, seenIds, results)
      }
    }
  }

  queryPoint(px: number, py: number): Annotation[] {
    const results: Annotation[] = []
    const seenIds = new Set<string>()
    this.queryPointNode(this.root, px, py, seenIds, results)
    return results
  }

  clear(): void {
    this.root.annotations = []
    this.root.children = null
  }
}

export function viewportToImageCoordinates(
  viewportX: number,
  viewportY: number,
  viewport: Viewport,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number } {
  const imageCenterX = viewport.offsetX + viewport.imageWidth / 2
  const imageCenterY = viewport.offsetY + viewport.imageHeight / 2
  const canvasCenterX = canvasWidth / 2
  const canvasCenterY = canvasHeight / 2

  const x = (viewportX - canvasCenterX) / viewport.scale + imageCenterX
  const y = (viewportY - canvasCenterY) / viewport.scale + imageCenterY

  return { x, y }
}

export function getViewportBounds(
  viewport: Viewport,
  canvasWidth: number,
  canvasHeight: number
): { x: number; y: number; width: number; height: number } {
  const padding = 100
  const { x: minX, y: minY } = viewportToImageCoordinates(-padding, -padding, viewport, canvasWidth, canvasHeight)
  const { x: maxX, y: maxY } = viewportToImageCoordinates(
    canvasWidth + padding,
    canvasHeight + padding,
    viewport,
    canvasWidth,
    canvasHeight
  )

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  }
}
