<script setup lang="ts">
import { NButton, NEmpty, NTag } from 'naive-ui'

import { useMapStore, type SelectionResult } from '@/stores/map'
import { resourceKindLabels } from '@/utils/floodLabels'

const emit = defineEmits<{
  clear: []
  select: [result: SelectionResult]
}>()

const mapStore = useMapStore()

function isSelectedResult(result: SelectionResult) {
  return mapStore.selectedFeature?.kind === result.kind && mapStore.selectedFeature.id === result.id
}
</script>

<template>
  <aside v-if="mapStore.selectionGeometry" class="spatial-selection">
    <header class="spatial-selection__header">
      <div>
        <strong>空间选择</strong>
        <span>
          共 {{ mapStore.selectionSummary.total }} 项 · 站点
          {{ mapStore.selectionSummary.monitoringStations }} / 险情
          {{ mapStore.selectionSummary.riskAreas }} / 队伍
          {{ mapStore.selectionSummary.rescueTeams }}
        </span>
      </div>
      <n-button text size="small" @click="emit('clear')">清除</n-button>
    </header>

    <n-empty
      v-if="mapStore.selectionResults.length === 0"
      description="选择范围内暂无监测站点、积水区域或救援队伍"
      size="small"
    />

    <div v-else class="spatial-selection__list">
      <button
        v-for="result in mapStore.selectionResults"
        :key="`${result.kind}-${result.id}`"
        class="spatial-selection__item"
        :class="{ 'spatial-selection__item--active': isSelectedResult(result) }"
        type="button"
        :aria-pressed="isSelectedResult(result)"
        @click="emit('select', result)"
      >
        <span>
          <strong>{{ result.name }}</strong>
          <em>{{ resourceKindLabels[result.kind] }}</em>
        </span>
        <n-tag size="small" round>{{ result.status }}</n-tag>
      </button>
    </div>
  </aside>
</template>

<style scoped>
.spatial-selection {
  position: absolute;
  z-index: 1;
  right: 14px;
  bottom: 108px;
  display: grid;
  width: min(380px, calc(100% - 28px));
  min-height: 0;
  max-height: min(360px, calc(100% - 160px));
  grid-template-rows: auto minmax(0, 1fr);
  gap: 10px;
  padding: 12px;
  border: 1px solid #31536d;
  border-radius: 8px;
  background: rgb(16 20 24 / 90%);
  backdrop-filter: blur(8px);
}

.spatial-selection__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.spatial-selection__header strong,
.spatial-selection__header span {
  display: block;
}

.spatial-selection__header strong {
  color: #f5f8fb;
  font-size: 13px;
}

.spatial-selection__header span {
  margin-top: 3px;
  color: #9fb1c3;
  font-size: 12px;
}

.spatial-selection__list {
  display: grid;
  min-height: 0;
  align-content: start;
  gap: 8px;
  overflow: auto;
  padding-right: 2px;
  overscroll-behavior: contain;
}

.spatial-selection__item {
  display: flex;
  width: 100%;
  min-height: 52px;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 10px;
  border: 1px solid #28323d;
  border-radius: 8px;
  color: inherit;
  background: #101820;
  text-align: left;
  cursor: pointer;
}

.spatial-selection__item:hover {
  border-color: #1f9cf0;
  background: #122233;
}

.spatial-selection__item--active {
  border-color: #43adf5;
  background: #132a3a;
  box-shadow: inset 3px 0 0 #43adf5;
}

.spatial-selection__item:focus-visible {
  outline: 2px solid #43adf5;
  outline-offset: 2px;
}

.spatial-selection__item span {
  min-width: 0;
}

.spatial-selection__item strong,
.spatial-selection__item em {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.spatial-selection__item strong {
  color: #e6edf3;
  font-size: 13px;
}

.spatial-selection__item--active strong {
  color: #ffffff;
}

.spatial-selection__item em {
  margin-top: 4px;
  color: #8fa1b3;
  font-size: 12px;
  font-style: normal;
}
</style>
