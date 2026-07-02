<script setup lang="ts">
import { computed } from 'vue'
import { NButton, NDescriptions, NDescriptionsItem, NEmpty, NTag } from 'naive-ui'

import { useFloodStore } from '@/stores/flood'
import { useMapStore } from '@/stores/map'
import {
  drainageFacilityStatusLabels,
  drainageFacilityTypeLabels,
  getEntityStatusTone,
  monitoringStationStatusLabels,
  monitoringStationTypeLabels,
  rescueTeamStatusLabels,
  rescueTeamTypeLabels,
  riskLevelLabels,
} from '@/utils/floodLabels'

const floodStore = useFloodStore()
const mapStore = useMapStore()
const entity = computed(() => floodStore.selectedEntityDetail)

function removeSelectedUserRiskArea() {
  if (!entity.value || entity.value.kind !== 'risk-area') {
    return
  }

  if (floodStore.removeUserRiskArea(entity.value.id)) {
    mapStore.removeSelectionResult({ kind: 'risk-area', id: entity.value.id })
    mapStore.setSelectedFeature(null)
  }
}
</script>

<template>
  <section class="detail-panel">
    <div class="detail-panel__header">
      <h2>对象详情</h2>
      <div v-if="entity" class="detail-panel__actions">
        <n-tag size="small" :type="getEntityStatusTone(entity)" round>
          <template v-if="entity.kind === 'monitoring-station'">
            {{ monitoringStationStatusLabels[entity.status] }}
          </template>
          <template v-else-if="entity.kind === 'risk-area'">
            {{ riskLevelLabels[entity.level] }}
          </template>
          <template v-else-if="entity.kind === 'rescue-team'">
            {{ rescueTeamStatusLabels[entity.status] }}
          </template>
          <template v-else>{{ drainageFacilityStatusLabels[entity.status] }}</template>
        </n-tag>
        <n-button
          v-if="entity.kind === 'risk-area' && entity.createdByUser"
          text
          size="small"
          type="error"
          @click="removeSelectedUserRiskArea"
        >
          删除
        </n-button>
      </div>
    </div>

    <n-empty v-if="!entity" description="请选择地图或列表对象" size="small" />

    <n-descriptions v-else :column="2" size="small" label-placement="top">
      <n-descriptions-item label="名称">{{ entity.name }}</n-descriptions-item>
      <n-descriptions-item label="行政区">{{ entity.district }}</n-descriptions-item>

      <template v-if="entity.kind === 'monitoring-station'">
        <n-descriptions-item label="站点类型">
          {{ monitoringStationTypeLabels[entity.type] }}
        </n-descriptions-item>
        <n-descriptions-item label="实时值">
          {{ entity.latestValue }}{{ entity.unit }}
        </n-descriptions-item>
        <n-descriptions-item label="警戒值">
          {{ entity.warningValue }}{{ entity.unit }}
        </n-descriptions-item>
        <n-descriptions-item label="更新时间">{{ entity.updatedAt }}</n-descriptions-item>
      </template>

      <template v-else-if="entity.kind === 'risk-area'">
        <n-descriptions-item label="影响面积">{{ entity.affectedArea }} km²</n-descriptions-item>
        <n-descriptions-item label="影响人口"
          >{{ entity.affectedPopulation }} 人</n-descriptions-item
        >
        <n-descriptions-item label="上报来源">
          {{ entity.source === 'sensor' ? '传感器识别' : '现场上报' }}
        </n-descriptions-item>
        <n-descriptions-item label="上报时间">{{ entity.reportedAt }}</n-descriptions-item>
      </template>

      <template v-else-if="entity.kind === 'rescue-team'">
        <n-descriptions-item label="队伍类型">
          {{ rescueTeamTypeLabels[entity.type] }}
        </n-descriptions-item>
        <n-descriptions-item label="编成"
          >{{ entity.members }} 人 / {{ entity.vehicles }} 车</n-descriptions-item
        >
        <n-descriptions-item label="联系人">{{ entity.contact }}</n-descriptions-item>
        <n-descriptions-item label="更新时间">{{ entity.updatedAt }}</n-descriptions-item>
      </template>

      <template v-else>
        <n-descriptions-item label="设施类型">
          {{ drainageFacilityTypeLabels[entity.type] }}
        </n-descriptions-item>
        <n-descriptions-item label="排水能力">{{ entity.capacity }} m³/h</n-descriptions-item>
        <n-descriptions-item label="当前负载">{{ entity.loadRate }}%</n-descriptions-item>
        <n-descriptions-item label="更新时间">{{ entity.updatedAt }}</n-descriptions-item>
      </template>
    </n-descriptions>
  </section>
</template>

<style scoped>
.detail-panel {
  min-height: 150px;
  padding: 14px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(21 27 34 / 92%);
}

.detail-panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}

.detail-panel__header h2 {
  margin: 0;
  color: #f5f8fb;
  font-size: 15px;
}

.detail-panel__actions {
  display: flex;
  align-items: center;
  gap: 8px;
}
</style>
