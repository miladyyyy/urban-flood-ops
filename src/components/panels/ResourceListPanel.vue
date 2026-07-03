<script setup lang="ts">
import { computed, watch } from 'vue'
import { useVirtualList } from '@vueuse/core'
import { NEmpty, NTag } from 'naive-ui'
import { ListOutline } from '@vicons/ionicons5'

import CollapsiblePanel from '@/components/panels/CollapsiblePanel.vue'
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
const virtualItemHeight = 74

const entities = computed(() => floodStore.filteredEntities)
const {
  list: virtualEntities,
  containerProps,
  wrapperProps,
  scrollTo,
} = useVirtualList(entities, {
  itemHeight: virtualItemHeight,
  overscan: 8,
})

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

function scrollEntityIntoView(entity: FloodResourceKind | null | undefined, id?: string) {
  if (!entity || !id) {
    return
  }

  const index = entities.value.findIndex((item) => item.kind === entity && item.id === id)

  if (index >= 0) {
    scrollTo(index)
  }
}

watch(
  () => floodStore.selectedEntity,
  (selectedEntity) => {
    if (!selectedEntity) {
      return
    }

    scrollEntityIntoView(selectedEntity.kind, selectedEntity.id)
  },
  { deep: true },
)

watch(
  () => entities.value,
  () => {
    scrollEntityIntoView(floodStore.selectedEntity?.kind, floodStore.selectedEntity?.id)
  },
)
</script>

<template>
  <CollapsiblePanel
    title="数据列表"
    :icon="ListOutline"
    content-class="resource-panel__content"
    fill
  >
    <template #actions>
      <span class="resource-count">{{ entities.length }} 项</span>
    </template>

    <div class="resource-panel">
      <n-empty v-if="entities.length === 0" description="当前筛选条件下暂无数据" size="small" />

      <div v-else v-bind="containerProps" class="resource-list" @click="selectEntityFromEvent">
        <div v-bind="wrapperProps" class="resource-list__inner">
          <button
            v-for="{ data: entity, index } in virtualEntities"
            :key="entityKey(entity)"
            class="resource-item"
            :class="{ 'resource-item--selected': isSelected(entity) }"
            :data-kind="entity.kind"
            :data-id="entity.id"
            :aria-posinset="index + 1"
            :aria-setsize="entities.length"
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
      </div>
    </div>
  </CollapsiblePanel>
</template>

<style scoped>
.resource-panel {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}

.resource-count {
  color: #8fa1b3;
  font-size: 12px;
}

.resource-list {
  min-height: 0;
  flex: 1;
  overflow: auto;
  overscroll-behavior: auto;
  padding-right: 4px;
}

.resource-list__inner {
  display: grid;
  align-content: start;
  gap: 8px;
}

.resource-item {
  display: flex;
  width: 100%;
  height: 66px;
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

@media (max-width: 1180px) {
  .resource-list {
    flex: 0 0 auto;
    max-height: min(520px, 65vh);
  }
}
</style>
