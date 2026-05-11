<template>
  <div class="info-panel">
    <div class="info-item">
      <span class="info-label">缩放比例:</span>
      <span class="info-value">{{ zoomPercentage }}</span>
    </div>
    <div class="info-item">
      <span class="info-label">视口范围:</span>
      <span class="info-value">{{ viewportRange }}</span>
    </div>
    <div class="info-item">
      <span class="info-label">可见标注:</span>
      <span class="info-value highlight">{{ visibleCount }} 个</span>
    </div>
    <div class="info-item">
      <span class="info-label">总标注数:</span>
      <span class="info-value">{{ totalCount }} 个</span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { Viewport } from '@/types'

interface Props {
  viewport: Viewport
  visibleCount: number
  totalCount: number
  canvasWidth: number
  canvasHeight: number
}

const props = defineProps<Props>()

const zoomPercentage = computed(() => {
  return `${(props.viewport.scale * 100).toFixed(1)}%`
})

const viewportRange = computed(() => {
  const v = props.viewport
  
  const imageCenterX = v.offsetX + v.imageWidth / 2
  const imageCenterY = v.offsetY + v.imageHeight / 2
  const canvasCenterX = props.canvasWidth / 2
  const canvasCenterY = props.canvasHeight / 2
  
  const viewportMinX = (-canvasCenterX) / v.scale + imageCenterX
  const viewportMaxX = (props.canvasWidth - canvasCenterX) / v.scale + imageCenterX
  const viewportMinY = (-canvasCenterY) / v.scale + imageCenterY
  const viewportMaxY = (props.canvasHeight - canvasCenterY) / v.scale + imageCenterY
  
  const clampedMinX = Math.max(0, Math.round(viewportMinX))
  const clampedMaxX = Math.min(v.imageWidth, Math.round(viewportMaxX))
  const clampedMinY = Math.max(0, Math.round(viewportMinY))
  const clampedMaxY = Math.min(v.imageHeight, Math.round(viewportMaxY))
  
  return `X: [${clampedMinX}, ${clampedMaxX}], Y: [${clampedMinY}, ${clampedMaxY}]`
})
</script>

<style scoped>
.info-panel {
  position: absolute;
  right: 16px;
  top: 16px;
  background: rgba(30, 30, 46, 0.95);
  border-radius: 12px;
  padding: 16px;
  min-width: 280px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 10;
}

.info-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.05);
}

.info-item:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.info-label {
  font-size: 13px;
  color: #888;
  font-weight: 500;
}

.info-value {
  font-size: 13px;
  color: #e0e0e0;
  font-weight: 600;
  font-family: 'SF Mono', 'Monaco', 'Inconsolata', monospace;
}

.info-value.highlight {
  color: #10B981;
}
</style>
