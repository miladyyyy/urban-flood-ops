<script setup lang="ts">
import { computed } from 'vue'
import { NButton, NCheckboxGroup, NIcon, NSelect } from 'naive-ui'
import { FunnelOutline } from '@vicons/ionicons5'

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
  <section class="panel">
    <div class="panel__header">
      <h2>
        <n-icon>
          <FunnelOutline />
        </n-icon>
        分类筛选
      </h2>
      <n-button text size="small" @click="floodStore.resetFilters">清空</n-button>
    </div>

    <div class="filter-group">
      <label>险情等级</label>
      <n-checkbox-group v-model:value="riskLevels" :options="riskLevelOptions" />
    </div>

    <div class="filter-group">
      <label>队伍类型</label>
      <n-select v-model:value="rescueTeamTypes" multiple size="small" :options="teamTypeOptions" />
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
  </section>
</template>

<style scoped>
.panel {
  padding: 14px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(21 27 34 / 92%);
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
