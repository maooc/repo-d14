<template>
  <div
    ref="containerRef"
    class="canvas-container"
    @wheel="handleWheel"
    @mousedown="handleMouseDown"
    @mousemove="handleMouseMove"
    @mouseup="handleMouseUp"
    @mouseleave="handleMouseLeave"
    @contextmenu.prevent
  >
    <canvas ref="canvasRef"></canvas>
    <div
      v-if="hoveredAnnotation"
      class="hover-highlight"
      :style="hoverHighlightStyle"
    ></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import type { Annotation, Viewport, FilterState } from '@/types'
import { Quadtree, viewportToImageCoordinates, getViewportBounds } from '@/utils/spatialIndex'

interface Props {
  annotations: Annotation[]
  imageUrl: string
  imageWidth: number
  imageHeight: number
  filterState: FilterState
}

interface Emits {
  (e: 'viewport-change', viewport: Viewport): void
  (e: 'hover', annotation: Annotation | null): void
  (e: 'click', annotation: Annotation | null): void
  (e: 'visible-count', count: number): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const containerRef = ref<HTMLDivElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const hoveredAnnotation = ref<Annotation | null>(null)

const viewport = ref<Viewport>({
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  imageWidth: 0,
  imageHeight: 0
})

const isPanning = ref(false)
const lastMousePos = ref({ x: 0, y: 0 })
const quadtree = ref<Quadtree | null>(null)
const image = ref<HTMLImageElement | null>(null)
const visibleAnnotations = ref<Annotation[]>([])

const hoverHighlightStyle = computed(() => {
  if (!hoveredAnnotation.value) return {}
  
  const ann = hoveredAnnotation.value
  const canvas = canvasRef.value
  if (!canvas) return {}

  const { x: screenX, y: screenY } = imageToScreenCoordinates(ann.x, ann.y)
  const screenWidth = ann.width * viewport.value.scale
  const screenHeight = ann.height * viewport.value.scale

  return {
    left: `${screenX}px`,
    top: `${screenY}px`,
    width: `${screenWidth}px`,
    height: `${screenHeight}px`,
    borderColor: ann.color
  }
})

function imageToScreenCoordinates(imageX: number, imageY: number): { x: number; y: number } {
  const v = viewport.value
  const canvas = canvasRef.value
  if (!canvas) return { x: 0, y: 0 }

  const imageCenterX = v.offsetX + v.imageWidth / 2
  const imageCenterY = v.offsetY + v.imageHeight / 2
  const canvasCenterX = canvas.width / 2
  const canvasCenterY = canvas.height / 2

  const x = (imageX - imageCenterX) * v.scale + canvasCenterX
  const y = (imageY - imageCenterY) * v.scale + canvasCenterY

  return { x, y }
}

function initViewport() {
  const canvas = canvasRef.value
  if (!canvas) return

  const scaleX = canvas.width / props.imageWidth
  const scaleY = canvas.height / props.imageHeight
  const initialScale = Math.min(scaleX, scaleY, 1)

  viewport.value = {
    scale: initialScale,
    offsetX: 0,
    offsetY: 0,
    imageWidth: props.imageWidth,
    imageHeight: props.imageHeight
  }

  emit('viewport-change', viewport.value)
}

function initQuadtree() {
  quadtree.value = new Quadtree(0, 0, props.imageWidth, props.imageHeight)
  quadtree.value.insertAll(props.annotations)
}

function loadImage() {
  image.value = new Image()
  image.value.crossOrigin = 'anonymous'
  image.value.onload = render
  image.value.src = props.imageUrl
}

function getFilteredVisibleAnnotations(): Annotation[] {
  const bounds = getViewportBounds(
    viewport.value,
    canvasRef.value?.width || 0,
    canvasRef.value?.height || 0
  )

  const candidates = quadtree.value?.query(bounds.x, bounds.y, bounds.width, bounds.height) || []
  
  const seenIds = new Set<string>()
  const uniqueResults: Annotation[] = []
  
  for (const ann of candidates) {
    if (!seenIds.has(ann.id) && 
        props.filterState.visibleLabels.has(ann.label) &&
        !props.filterState.hiddenLabels.has(ann.label)) {
      seenIds.add(ann.id)
      uniqueResults.push(ann)
    }
  }
  
  return uniqueResults
}

function render() {
  const canvas = canvasRef.value
  const ctx = canvas?.getContext('2d')
  if (!canvas || !ctx) return

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  if (image.value && image.value.complete) {
    const { x: imageX, y: imageY } = imageToScreenCoordinates(0, 0)
    const scaledWidth = props.imageWidth * viewport.value.scale
    const scaledHeight = props.imageHeight * viewport.value.scale
    ctx.drawImage(image.value, imageX, imageY, scaledWidth, scaledHeight)
  }

  visibleAnnotations.value = getFilteredVisibleAnnotations()
  emit('visible-count', visibleAnnotations.value.length)

  for (const ann of visibleAnnotations.value) {
    const { x: screenX, y: screenY } = imageToScreenCoordinates(ann.x, ann.y)
    const screenWidth = ann.width * viewport.value.scale
    const screenHeight = ann.height * viewport.value.scale

    ctx.fillStyle = ann.color + '33'
    ctx.fillRect(screenX, screenY, screenWidth, screenHeight)

    ctx.strokeStyle = ann.color
    ctx.lineWidth = 2
    ctx.strokeRect(screenX, screenY, screenWidth, screenHeight)

    if (screenWidth > 40 && screenHeight > 40) {
      ctx.fillStyle = ann.color
      ctx.font = `${Math.max(10, 12 * viewport.value.scale)}px sans-serif`
      ctx.fillText(ann.label, screenX + 4, screenY + 14 * viewport.value.scale)
    }
  }

  if (hoveredAnnotation.value) {
    const ann = hoveredAnnotation.value
    const { x: screenX, y: screenY } = imageToScreenCoordinates(ann.x, ann.y)
    const screenWidth = ann.width * viewport.value.scale
    const screenHeight = ann.height * viewport.value.scale

    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.strokeRect(screenX, screenY, screenWidth, screenHeight)
    ctx.strokeStyle = ann.color
    ctx.lineWidth = 2
    ctx.strokeRect(screenX + 2, screenY + 2, screenWidth - 4, screenHeight - 4)
  }
}

function handleWheel(e: WheelEvent) {
  e.preventDefault()
  
  const delta = e.deltaY > 0 ? 0.9 : 1.1
  const newScale = Math.max(0.1, Math.min(10, viewport.value.scale * delta))
  
  const canvas = canvasRef.value
  if (!canvas) return

  const mouseX = e.offsetX
  const mouseY = e.offsetY
  const { x: imageX, y: imageY } = viewportToImageCoordinates(
    mouseX, mouseY, viewport.value, canvas.width, canvas.height
  )

  viewport.value.scale = newScale

  const newImageCenterX = viewport.value.offsetX + viewport.value.imageWidth / 2
  const newImageCenterY = viewport.value.offsetY + viewport.value.imageHeight / 2
  const canvasCenterX = canvas.width / 2
  const canvasCenterY = canvas.height / 2

  const targetImageCenterX = imageX - (mouseX - canvasCenterX) / newScale
  const targetImageCenterY = imageY - (mouseY - canvasCenterY) / newScale

  viewport.value.offsetX = targetImageCenterX - viewport.value.imageWidth / 2
  viewport.value.offsetY = targetImageCenterY - viewport.value.imageHeight / 2

  emit('viewport-change', viewport.value)
  render()
}

function handleMouseDown(e: MouseEvent) {
  if (e.button === 0) {
    isPanning.value = true
    lastMousePos.value = { x: e.clientX, y: e.clientY }
  }
}

function handleMouseMove(e: MouseEvent) {
  const canvas = canvasRef.value
  if (!canvas) return

  if (isPanning.value) {
    const dx = e.clientX - lastMousePos.value.x
    const dy = e.clientY - lastMousePos.value.y
    
    viewport.value.offsetX -= dx / viewport.value.scale
    viewport.value.offsetY -= dy / viewport.value.scale
    
    lastMousePos.value = { x: e.clientX, y: e.clientY }
    
    emit('viewport-change', viewport.value)
    render()
  } else {
    const rect = canvas.getBoundingClientRect()
    const mouseX = e.clientX - rect.left
    const mouseY = e.clientY - rect.top
    
    const { x: imageX, y: imageY } = viewportToImageCoordinates(
      mouseX, mouseY, viewport.value, canvas.width, canvas.height
    )

    const bounds = getViewportBounds(viewport.value, canvas.width, canvas.height)
    const candidates = quadtree.value?.query(bounds.x, bounds.y, bounds.width, bounds.height) || []
    
    const seenIds = new Set<string>()
    const filtered: Annotation[] = []
    
    for (const ann of candidates) {
      if (!seenIds.has(ann.id) &&
          props.filterState.visibleLabels.has(ann.label) &&
          !props.filterState.hiddenLabels.has(ann.label)) {
        seenIds.add(ann.id)
        filtered.push(ann)
      }
    }

    const hit = filtered.find(ann => 
      imageX >= ann.x && imageX <= ann.x + ann.width &&
      imageY >= ann.y && imageY <= ann.y + ann.height
    )

    if (hit !== hoveredAnnotation.value) {
      hoveredAnnotation.value = hit || null
      emit('hover', hoveredAnnotation.value)
      render()
    }
  }
}

function handleMouseUp(e: MouseEvent) {
  if (isPanning.value) {
    isPanning.value = false
  } else if (e.button === 0) {
    emit('click', hoveredAnnotation.value)
  }
}

function handleMouseLeave() {
  if (hoveredAnnotation.value) {
    hoveredAnnotation.value = null
    emit('hover', null)
    render()
  }
  isPanning.value = false
}

function resizeCanvas() {
  const container = containerRef.value
  const canvas = canvasRef.value
  if (!container || !canvas) return

  const dpr = window.devicePixelRatio || 1
  canvas.width = container.clientWidth * dpr
  canvas.height = container.clientHeight * dpr
  canvas.style.width = `${container.clientWidth}px`
  canvas.style.height = `${container.clientHeight}px`

  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.scale(dpr, dpr)
  }

  initViewport()
  render()
}

watch([() => props.annotations, () => props.filterState], () => {
  initQuadtree()
  render()
}, { deep: true })

onMounted(() => {
  initQuadtree()
  loadImage()
  resizeCanvas()
  window.addEventListener('resize', resizeCanvas)
})

onUnmounted(() => {
  window.removeEventListener('resize', resizeCanvas)
})

defineExpose({
  getViewport: () => viewport.value,
  setViewport: (newViewport: Partial<Viewport>) => {
    viewport.value = { ...viewport.value, ...newViewport }
    emit('viewport-change', viewport.value)
    render()
  },
  getVisibleCount: () => visibleAnnotations.value.length
})
</script>

<style scoped>
.canvas-container {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  cursor: grab;
  background-color: #1a1a2e;
}

.canvas-container:active {
  cursor: grabbing;
}

canvas {
  display: block;
}

.hover-highlight {
  position: absolute;
  pointer-events: none;
  border: 3px solid;
  border-radius: 2px;
  box-shadow: 0 0 10px currentColor, inset 0 0 10px rgba(255, 255, 255, 0.1);
  animation: pulse 1s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.7;
  }
}
</style>
