<script setup lang="ts">
import { computed } from 'vue'
import { NButton, NCheckboxGroup, NSelect } from 'naive-ui'
import { FunnelOutline } from '@vicons/ionicons5'

import CollapsiblePanel from '@/components/panels/CollapsiblePanel.vue'
import { useFloodStore } from '@/stores/flood'
import type {
  MonitoringStationStatus,
  RescueTeamStatus,
  RescueTeamType,
  RiskLevel,
} from '@/types/flood'

const floodStore = useFloodStore()

const riskLevelOptions: Array<{ label: string; value: RiskLevel }> = [
  { label: '一般', value: 'minor' },
  { label: '较重', value: 'moderate' },
  { label: '严重', value: 'severe' },
  { label: '危急', value: 'critical' },
]

const teamTypeOptions: Array<{ label: string; value: RescueTeamType }> = [
  { label: '消防', value: 'fire' },
  { label: '医疗', value: 'medical' },
  { label: '市政', value: 'municipal' },
  { label: '武警', value: 'armed-police' },
]

const teamStatusOptions: Array<{ label: string; value: RescueTeamStatus }> = [
  { label: '待命', value: 'standby' },
  { label: '出发', value: 'departed' },
  { label: '到达', value: 'arrived' },
  { label: '返回', value: 'returning' },
]

const stationStatusOptions: Array<{ label: string; value: MonitoringStationStatus }> = [
  { label: '正常', value: 'normal' },
  { label: '预警', value: 'warning' },
  { label: '超警戒', value: 'critical' },
]

const riskLevels = computed<RiskLevel[]>({
  get: () => floodStore.filters.riskLevels,
  set: (value) => floodStore.setFilters({ riskLevels: value }),
})

const rescueTeamTypes = computed<RescueTeamType[]>({
  get: () => floodStore.filters.rescueTeamTypes,
  set: (value) => floodStore.setFilters({ rescueTeamTypes: value }),
})

const rescueTeamStatuses = computed<RescueTeamStatus[]>({
  get: () => floodStore.filters.rescueTeamStatuses,
  set: (value) => floodStore.setFilters({ rescueTeamStatuses: value }),
})

const monitoringStationStatuses = computed<MonitoringStationStatus[]>({
  get: () => floodStore.filters.monitoringStationStatuses,
  set: (value) => floodStore.setFilters({ monitoringStationStatuses: value }),
})
</script>

<template>
  <CollapsiblePanel title="分类筛选" :icon="FunnelOutline" default-collapsed>
    <template #actions="{ collapsed }">
      <n-button v-if="!collapsed" text size="small" @click="floodStore.resetFilters">
        清空
      </n-button>
    </template>

    <div class="filter-content">
      <div class="filter-group">
        <label>险情等级</label>
        <n-checkbox-group v-model:value="riskLevels" :options="riskLevelOptions" />
      </div>

      <div class="filter-group">
        <label>队伍类型</label>
        <n-select
          v-model:value="rescueTeamTypes"
          multiple
          size="small"
          :options="teamTypeOptions"
        />
      </div>

      <div class="filter-group">
        <label>队伍状态</label>
        <n-select
          v-model:value="rescueTeamStatuses"
          multiple
          size="small"
          :options="teamStatusOptions"
        />
      </div>

      <div class="filter-group">
        <label>站点状态</label>
        <n-select
          v-model:value="monitoringStationStatuses"
          multiple
          size="small"
          :options="stationStatusOptions"
        />
      </div>
    </div>
  </CollapsiblePanel>
</template>

<style scoped>
.filter-group + .filter-group {
  margin-top: 14px;
}

.filter-group > label {
  display: block;
  margin-bottom: 8px;
  color: #91a4b7;
  font-size: 12px;
}

.filter-group :deep(.n-checkbox-group) {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 6px;
}
</style>
