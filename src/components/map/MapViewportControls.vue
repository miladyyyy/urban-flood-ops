<script setup lang="ts">
import { NInputNumber } from 'naive-ui'

import type { Coordinate } from '@/types/flood'

defineProps<{
  center: Coordinate
  zoom: number
}>()

const emit = defineEmits<{
  updateZoom: [zoom: number | null]
}>()
</script>

<template>
  <span class="map-viewport-controls__coord">中心 {{ center[0] }}, {{ center[1] }}</span>
  <div class="map-viewport-controls__zoom" aria-label="地图缩放级别">
    <span>Zoom</span>
    <n-input-number
      :value="zoom"
      size="tiny"
      :min="8"
      :max="18"
      :step="0.5"
      :precision="2"
      :show-button="false"
      @update:value="emit('updateZoom', $event)"
    />
  </div>
</template>

<style scoped>
.map-viewport-controls__coord,
.map-viewport-controls__zoom {
  position: absolute;
  bottom: 14px;
  padding: 6px 9px;
  border: 1px solid #28323d;
  border-radius: 6px;
  color: #9fb1c3;
  background: rgb(16 20 24 / 82%);
  font-size: 12px;
}

.map-viewport-controls__coord {
  left: 14px;
}

.map-viewport-controls__zoom {
  right: 14px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 6px 4px 9px;
}

.map-viewport-controls__zoom span {
  flex: 0 0 auto;
}

.map-viewport-controls__zoom :deep(.n-input-number) {
  width: 64px;
}

.map-viewport-controls__zoom :deep(.n-input) {
  --n-height: 24px;
  --n-color: rgb(12 18 24 / 72%);
  --n-color-focus: rgb(12 18 24 / 88%);
  --n-border: 1px solid #324252;
  --n-border-hover: 1px solid #43adf5;
  --n-border-focus: 1px solid #43adf5;
  --n-text-color: #d7e5f2;
  --n-caret-color: #43adf5;
  --n-border-radius: 5px;
}

.map-viewport-controls__zoom :deep(.n-input__input-el) {
  text-align: center;
}
</style>
