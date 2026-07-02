<script setup lang="ts">
import { NButton, NIcon, NSwitch } from 'naive-ui'
import { LayersOutline } from '@vicons/ionicons5'

import { useMapStore, type BusinessLayerKey } from '@/stores/map'

const mapStore = useMapStore()

const layers: Array<{ key: BusinessLayerKey; label: string; description: string }> = [
  { key: 'monitoringStations', label: '监测站点', description: '雨量站、水位站' },
  { key: 'riskAreas', label: '积水险情', description: '按等级渲染面图层' },
  { key: 'rescueTeams', label: '救援队伍', description: '驻点与调度状态' },
  { key: 'drainageFacilities', label: '排水设施', description: '泵站、管网' },
  { key: 'rainfallHeatmap', label: '雨量热力', description: '加分图层预留' },
]
</script>

<template>
  <section class="panel">
    <div class="panel__header">
      <h2>
        <n-icon>
          <LayersOutline />
        </n-icon>
        图层控制
      </h2>
      <n-button text size="small" @click="mapStore.resetLayerVisibility">重置</n-button>
    </div>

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
