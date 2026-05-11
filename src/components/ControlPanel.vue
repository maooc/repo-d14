<template>
  <div class="control-panel">
    <div class="panel-section">
      <h3 class="panel-title">缩放控制</h3>
      <div class="zoom-controls">
        <button @click="zoomIn" class="control-btn">放大 +</button>
        <button @click="zoomOut" class="control-btn">缩小 -</button>
        <button @click="resetView" class="control-btn reset-btn">重置</button>
      </div>
    </div>

    <div class="panel-section">
      <h3 class="panel-title">标签筛选</h3>
      <div class="filter-controls">
        <label class="filter-option">
          <input
            type="checkbox"
            :checked="isAllVisible"
            @change="toggleAllLabels"
          />
          <span class="filter-label">全部显示</span>
        </label>
        <div class="label-filters">
          <label
            v-for="label in LABELS"
            :key="label"
            class="filter-option"
          >
            <input
              type="checkbox"
              :checked="isLabelVisible(label)"
              :disabled="isLabelHidden(label)"
              @change="toggleLabelVisibility(label)"
            />
            <span
              class="filter-label"
              :class="{ 'strikethrough': isLabelHidden(label) }"
              :style="{ color: LABEL_COLORS[label] }"
            >
              {{ label }}
            </span>
          </label>
        </div>
      </div>
    </div>

    <div class="panel-section">
      <h3 class="panel-title">隐藏类别</h3>
      <div class="hide-controls">
        <label class="hide-option">
          <input
            type="checkbox"
            :checked="isAllHidden"
            @change="toggleAllHidden"
          />
          <span class="hide-label">全部隐藏</span>
        </label>
        <div class="label-hides">
          <label
            v-for="label in LABELS"
            :key="label"
            class="hide-option"
          >
            <input
              type="checkbox"
              :checked="isLabelHidden(label)"
              @change="toggleLabelHidden(label)"
            />
            <span
              class="hide-label"
              :style="{ color: LABEL_COLORS[label] }"
            >
              隐藏 {{ label }}
            </span>
          </label>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { LABELS, LABEL_COLORS } from '@/types'
import type { FilterState } from '@/types'

interface Props {
  filterState: FilterState
}

interface Emits {
  (e: 'zoom-in'): void
  (e: 'zoom-out'): void
  (e: 'reset-view'): void
  (e: 'filter-change', filterState: FilterState): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

const isAllVisible = computed(() => {
  return LABELS.every(label => props.filterState.visibleLabels.has(label))
})

const isAllHidden = computed(() => {
  return LABELS.every(label => props.filterState.hiddenLabels.has(label))
})

function isLabelVisible(label: string): boolean {
  return props.filterState.visibleLabels.has(label)
}

function isLabelHidden(label: string): boolean {
  return props.filterState.hiddenLabels.has(label)
}

function zoomIn() {
  emit('zoom-in')
}

function zoomOut() {
  emit('zoom-out')
}

function resetView() {
  emit('reset-view')
}

function toggleAllLabels(e: Event) {
  const checked = (e.target as HTMLInputElement).checked
  const newVisibleLabels = new Set(props.filterState.visibleLabels)
  
  if (checked) {
    LABELS.forEach(label => newVisibleLabels.add(label))
  } else {
    LABELS.forEach(label => newVisibleLabels.delete(label))
  }
  
  emit('filter-change', {
    visibleLabels: newVisibleLabels,
    hiddenLabels: new Set(props.filterState.hiddenLabels)
  })
}

function toggleLabelVisibility(label: string) {
  const newVisibleLabels = new Set(props.filterState.visibleLabels)
  
  if (newVisibleLabels.has(label)) {
    newVisibleLabels.delete(label)
  } else {
    newVisibleLabels.add(label)
  }
  
  emit('filter-change', {
    visibleLabels: newVisibleLabels,
    hiddenLabels: new Set(props.filterState.hiddenLabels)
  })
}

function toggleAllHidden(e: Event) {
  const checked = (e.target as HTMLInputElement).checked
  const newHiddenLabels = new Set(props.filterState.hiddenLabels)
  
  if (checked) {
    LABELS.forEach(label => newHiddenLabels.add(label))
  } else {
    LABELS.forEach(label => newHiddenLabels.delete(label))
  }
  
  emit('filter-change', {
    visibleLabels: new Set(props.filterState.visibleLabels),
    hiddenLabels: newHiddenLabels
  })
}

function toggleLabelHidden(label: string) {
  const newHiddenLabels = new Set(props.filterState.hiddenLabels)
  
  if (newHiddenLabels.has(label)) {
    newHiddenLabels.delete(label)
  } else {
    newHiddenLabels.add(label)
  }
  
  emit('filter-change', {
    visibleLabels: new Set(props.filterState.visibleLabels),
    hiddenLabels: newHiddenLabels
  })
}
</script>

<style scoped>
.control-panel {
  position: absolute;
  left: 16px;
  top: 16px;
  background: rgba(30, 30, 46, 0.95);
  border-radius: 12px;
  padding: 16px;
  width: 240px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.1);
  z-index: 10;
}

.panel-section {
  margin-bottom: 16px;
}

.panel-section:last-child {
  margin-bottom: 0;
}

.panel-title {
  font-size: 14px;
  font-weight: 600;
  color: #e0e0e0;
  margin: 0 0 10px 0;
  padding-bottom: 6px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
}

.zoom-controls {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.control-btn {
  flex: 1;
  min-width: 60px;
  padding: 8px 12px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  border-radius: 6px;
  color: white;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.control-btn:hover {
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
}

.control-btn:active {
  transform: translateY(0);
}

.reset-btn {
  background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
}

.reset-btn:hover {
  box-shadow: 0 4px 12px rgba(245, 87, 108, 0.4);
}

.filter-controls,
.hide-controls {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.filter-option,
.hide-option {
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  padding: 6px 8px;
  border-radius: 6px;
  transition: background 0.2s ease;
}

.filter-option:hover,
.hide-option:hover {
  background: rgba(255, 255, 255, 0.05);
}

.filter-option input[type="checkbox"],
.hide-option input[type="checkbox"] {
  width: 16px;
  height: 16px;
  accent-color: #667eea;
  cursor: pointer;
}

.filter-label,
.hide-label {
  font-size: 13px;
  color: #b0b0b0;
  transition: color 0.2s ease;
}

.filter-label.strikethrough {
  text-decoration: line-through;
  opacity: 0.5;
}

.label-filters,
.label-hides {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 4px;
  padding-left: 8px;
}

.label-filters .filter-option,
.label-hides .hide-option {
  padding: 4px 6px;
}

.label-filters .filter-label,
.label-hides .hide-label {
  font-weight: 500;
}
</style>
