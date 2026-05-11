<template>
  <div class="app-container">
    <AnnotationCanvas
      ref="canvasRef"
      :annotations="annotations"
      :image-url="MOCK_IMAGE_URL"
      :image-width="MOCK_IMAGE_SIZE.width"
      :image-height="MOCK_IMAGE_SIZE.height"
      :filter-state="filterState"
      @viewport-change="handleViewportChange"
      @hover="handleHover"
      @click="handleClick"
      @visible-count="handleVisibleCount"
    />

    <ControlPanel
      :filter-state="filterState"
      @zoom-in="handleZoomIn"
      @zoom-out="handleZoomOut"
      @reset-view="handleResetView"
      @filter-change="handleFilterChange"
    />

    <InfoPanel
      :viewport="viewport"
      :visible-count="visibleCount"
      :total-count="annotations.length"
      :canvas-width="canvasSize.width"
      :canvas-height="canvasSize.height"
    />

    <div
      v-if="selectedAnnotation"
      class="annotation-info-popup"
      :style="popupStyle"
    >
      <div class="popup-header">
        <span class="popup-title">标注信息</span>
        <button @click="closePopup" class="popup-close">×</button>
      </div>
      <div class="popup-content">
        <div class="info-row">
          <span class="info-key">ID:</span>
          <span class="info-value">{{ selectedAnnotation.info.id }}</span>
        </div>
        <div class="info-row">
          <span class="info-key">标签:</span>
          <span
            class="info-value label-tag"
            :style="{ backgroundColor: selectedAnnotation.color + '33', color: selectedAnnotation.color }"
          >
            {{ selectedAnnotation.info.label }}
          </span>
        </div>
        <div class="info-row">
          <span class="info-key">位置:</span>
          <span class="info-value">
            X: {{ Math.round(selectedAnnotation.info.position.x) }},
            Y: {{ Math.round(selectedAnnotation.info.position.y) }}
          </span>
        </div>
        <div class="info-row">
          <span class="info-key">尺寸:</span>
          <span class="info-value">
            {{ Math.round(selectedAnnotation.info.position.width) }} ×
            {{ Math.round(selectedAnnotation.info.position.height) }}
          </span>
        </div>
        <div class="info-row">
          <span class="info-key">面积:</span>
          <span class="info-value">
            {{ selectedAnnotation.info.area.toLocaleString() }} px²
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted } from 'vue'
import type { Annotation, Viewport, FilterState } from '@/types'
import { generateMockAnnotations, MOCK_IMAGE_SIZE, MOCK_IMAGE_URL } from '@/utils/mockData'
import { loadFilterState, saveFilterState } from '@/utils/storage'
import AnnotationCanvas from './components/AnnotationCanvas.vue'
import ControlPanel from './components/ControlPanel.vue'
import InfoPanel from './components/InfoPanel.vue'

const initialFilterState = loadFilterState()
const initialAnnotations = generateMockAnnotations()

const canvasRef = ref<InstanceType<typeof AnnotationCanvas> | null>(null)

const annotations = ref<Annotation[]>(initialAnnotations)
const filterState = ref<FilterState>(initialFilterState)

const viewport = ref<Viewport>({
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  imageWidth: MOCK_IMAGE_SIZE.width,
  imageHeight: MOCK_IMAGE_SIZE.height
})

const visibleCount = ref(0)
const canvasSize = reactive({ 
  width: typeof window !== 'undefined' ? window.innerWidth : 1200, 
  height: typeof window !== 'undefined' ? window.innerHeight : 800 
})
const selectedAnnotation = ref<Annotation | null>(null)
const popupPosition = ref({ x: 0, y: 0 })

const popupStyle = ref({
  left: '0px',
  top: '0px'
})

function handleViewportChange(newViewport: Viewport) {
  viewport.value = { ...newViewport }
}

function handleHover(annotation: Annotation | null) {
}

function handleClick(annotation: Annotation | null) {
  if (annotation) {
    selectedAnnotation.value = annotation
    updatePopupPosition()
  } else {
    selectedAnnotation.value = null
  }
}

function handleVisibleCount(count: number) {
  visibleCount.value = count
}

function handleZoomIn() {
  if (canvasRef.value) {
    const currentViewport = canvasRef.value.getViewport()
    const newScale = Math.min(10, currentViewport.scale * 1.2)
    canvasRef.value.setViewport({ scale: newScale })
  }
}

function handleZoomOut() {
  if (canvasRef.value) {
    const currentViewport = canvasRef.value.getViewport()
    const newScale = Math.max(0.1, currentViewport.scale * 0.8)
    canvasRef.value.setViewport({ scale: newScale })
  }
}

function handleResetView() {
  if (canvasRef.value) {
    canvasRef.value.setViewport({
      scale: 1,
      offsetX: 0,
      offsetY: 0
    })
  }
}

function handleFilterChange(newFilterState: FilterState) {
  filterState.value = newFilterState
  saveFilterState(newFilterState)
}

function closePopup() {
  selectedAnnotation.value = null
}

function updatePopupPosition() {
  popupStyle.value = {
    left: '50%',
    top: '50%'
  }
}

onMounted(() => {
  const updateCanvasSize = () => {
    canvasSize.width = window.innerWidth
    canvasSize.height = window.innerHeight
  }
  
  updateCanvasSize()
  window.addEventListener('resize', updateCanvasSize)
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body, #app {
  width: 100%;
  height: 100%;
  overflow: hidden;
}
</style>

<style scoped>
.app-container {
  width: 100%;
  height: 100%;
  position: relative;
  background-color: #0f0f1a;
}

.annotation-info-popup {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: rgba(30, 30, 46, 0.98);
  border-radius: 16px;
  padding: 0;
  min-width: 320px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 100;
  animation: popupIn 0.3s ease-out;
}

@keyframes popupIn {
  from {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

.popup-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.popup-title {
  font-size: 16px;
  font-weight: 600;
  color: #e0e0e0;
}

.popup-close {
  width: 28px;
  height: 28px;
  border: none;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 50%;
  color: #888;
  font-size: 20px;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.2s ease;
}

.popup-close:hover {
  background: rgba(255, 255, 255, 0.2);
  color: #fff;
}

.popup-content {
  padding: 20px;
}

.info-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.info-row:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.info-key {
  font-size: 14px;
  color: #888;
  font-weight: 500;
}

.info-value {
  font-size: 14px;
  color: #e0e0e0;
  font-weight: 600;
  font-family: 'SF Mono', 'Monaco', 'Inconsolata', monospace;
}

.label-tag {
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
}
</style>
