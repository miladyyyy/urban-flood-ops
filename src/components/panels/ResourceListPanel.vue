<script setup lang="ts">
import { computed, nextTick, ref, watch, type ComponentPublicInstance } from 'vue'
import { NEmpty, NIcon, NTag } from 'naive-ui'
import { ListOutline } from '@vicons/ionicons5'

import { useFloodStore } from '@/stores/flood'
import { useMapStore } from '@/stores/map'
import type { FloodEntity, FloodResourceKind } from '@/types/flood'
import {
  getEntityStatus,
  getEntityStatusTone,
  getEntitySubtitle,
  resourceKindLabels,
} from '@/utils/floodLabels'

const floodStore = useFloodStore()
const mapStore = useMapStore()
const itemElements = ref<Record<string, HTMLElement>>({})

const entities = computed(() => floodStore.filteredEntities)

function entityKey(entity: FloodEntity) {
  return `${entity.kind}-${entity.id}`
}

function selectEntityFromEvent(event: MouseEvent) {
  const item = (event.target as Element | null)?.closest<HTMLButtonElement>('.resource-item')
  const kind = item?.dataset.kind as FloodResourceKind | undefined
  const id = item?.dataset.id

  if (!kind || !id) {
    return
  }

  floodStore.selectEntity(kind, id)
  mapStore.setSelectedFeature({ kind, id })
}

function isSelected(entity: FloodEntity) {
  return (
    floodStore.selectedEntity?.kind === entity.kind && floodStore.selectedEntity.id === entity.id
  )
}

function setItemElement(entity: FloodEntity, element: Element | ComponentPublicInstance | null) {
  const key = entityKey(entity)

  if (element instanceof HTMLElement) {
    itemElements.value[key] = element
    return
  }

  delete itemElements.value[key]
}

watch(
  () => floodStore.selectedEntity,
  async (selectedEntity) => {
    if (!selectedEntity) {
      return
    }

    await nextTick()
    itemElements.value[`${selectedEntity.kind}-${selectedEntity.id}`]?.scrollIntoView({
      block: 'nearest',
      behavior: 'smooth',
    })
  },
  { deep: true },
)
</script>

<template>
  <section class="panel resource-panel">
    <div class="panel__header">
      <h2>
        <n-icon>
          <ListOutline />
        </n-icon>
        数据列表
      </h2>
      <span>{{ entities.length }} 项</span>
    </div>

    <n-empty v-if="entities.length === 0" description="当前筛选条件下暂无数据" size="small" />

    <div v-else class="resource-list" @click="selectEntityFromEvent">
      <button
        v-for="entity in entities"
        :key="entityKey(entity)"
        :ref="(element) => setItemElement(entity, element)"
        class="resource-item"
        :class="{ 'resource-item--selected': isSelected(entity) }"
        :data-kind="entity.kind"
        :data-id="entity.id"
        type="button"
      >
        <span class="resource-item__main">
          <strong>{{ entity.name }}</strong>
          <em>{{ resourceKindLabels[entity.kind] }} · {{ getEntitySubtitle(entity) }}</em>
        </span>
        <n-tag size="small" :type="getEntityStatusTone(entity)" round>
          {{ getEntityStatus(entity) }}
        </n-tag>
      </button>
    </div>
  </section>
</template>

<style scoped>
.panel {
  min-height: 0;
  padding: 14px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(21 27 34 / 92%);
}

.resource-panel {
  display: flex;
  flex-direction: column;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.panel__header h2 {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0;
  color: #f5f8fb;
  font-size: 15px;
}

.panel__header span {
  color: #8fa1b3;
  font-size: 12px;
}

.resource-list {
  display: grid;
  min-height: 0;
  gap: 8px;
  overflow: auto;
  padding-right: 4px;
}

.resource-item {
  display: flex;
  width: 100%;
  min-height: 62px;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px;
  border: 1px solid #28323d;
  border-radius: 8px;
  color: inherit;
  background: #101820;
  text-align: left;
  cursor: pointer;
}

.resource-item:hover,
.resource-item--selected {
  border-color: #1f9cf0;
  background: #122233;
}

.resource-item__main {
  min-width: 0;
}

.resource-item strong,
.resource-item em {
  display: block;
}

.resource-item strong {
  overflow: hidden;
  color: #e6edf3;
  font-size: 13px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.resource-item em {
  margin-top: 4px;
  overflow: hidden;
  color: #8fa1b3;
  font-size: 12px;
  font-style: normal;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
