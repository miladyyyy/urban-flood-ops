<script setup lang="ts">
import { NButton, NSwitch } from 'naive-ui'
import { LayersOutline } from '@vicons/ionicons5'

import CollapsiblePanel from '@/components/panels/CollapsiblePanel.vue'
import { useMapStore, type BusinessLayerKey } from '@/stores/map'

const mapStore = useMapStore()

const layers: Array<{ key: BusinessLayerKey; label: string; description: string }> = [
  { key: 'monitoringStations', label: '监测站点', description: '雨量站、水位站' },
  { key: 'riskAreas', label: '积水险情', description: '按等级渲染面图层' },
  { key: 'rescueTeams', label: '救援队伍', description: '驻点与调度状态' },
  { key: 'drainageFacilities', label: '排水设施', description: '泵站、管网' },
  { key: 'rainfallHeatmap', label: '雨量热力', description: '按实时雨强加权' },
]
</script>

<template>
  <CollapsiblePanel title="图层控制" :icon="LayersOutline" default-collapsed>
    <template #actions="{ collapsed }">
      <n-button v-if="!collapsed" text size="small" @click="mapStore.resetLayerVisibility">
        重置
      </n-button>
    </template>

    <div class="layer-list">
      <label v-for="layer in layers" :key="layer.key" class="layer-item">
        <span>
          <strong>{{ layer.label }}</strong>
          <em>{{ layer.description }}</em>
        </span>
        <n-switch
          :value="mapStore.layerVisibility[layer.key]"
          size="small"
          @update:value="(visible) => mapStore.setLayerVisible(layer.key, visible)"
        />
      </label>
    </div>
  </CollapsiblePanel>
</template>

<style scoped>
.layer-list {
  display: grid;
  gap: 10px;
}

.layer-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.layer-item strong,
.layer-item em {
  display: block;
}

.layer-item strong {
  color: #e6edf3;
  font-size: 13px;
  font-style: normal;
}

.layer-item em {
  margin-top: 2px;
  color: #8fa1b3;
  font-size: 12px;
  font-style: normal;
}
</style>
