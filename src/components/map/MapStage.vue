<script setup lang="ts">
import { NButton, NIcon, NRadioButton, NRadioGroup } from 'naive-ui'
import { LocateOutline, MapOutline, ScanOutline } from '@vicons/ionicons5'

import { useMapStore, type BaseMapType } from '@/stores/map'

const mapStore = useMapStore()

const baseMapOptions: Array<{ label: string; value: BaseMapType }> = [
  { label: '矢量', value: 'vector' },
  { label: '影像', value: 'satellite' },
]
</script>

<template>
  <section class="map-stage" aria-label="地图态势区域">
    <div class="map-stage__toolbar">
      <n-radio-group
        :value="mapStore.baseMap"
        size="small"
        @update:value="(value) => mapStore.setBaseMap(value as BaseMapType)"
      >
        <n-radio-button v-for="option in baseMapOptions" :key="option.value" :value="option.value">
          {{ option.label }}
        </n-radio-button>
      </n-radio-group>
      <n-button quaternary circle size="small" title="定位至武汉中心">
        <template #icon>
          <n-icon>
            <LocateOutline />
          </n-icon>
        </template>
      </n-button>
      <n-button quaternary circle size="small" title="空间查询">
        <template #icon>
          <n-icon>
            <ScanOutline />
          </n-icon>
        </template>
      </n-button>
    </div>

    <div class="map-stage__grid">
      <div class="map-stage__center">
        <n-icon :size="42">
          <MapOutline />
        </n-icon>
        <h2>OpenLayers 地图容器</h2>
        <p>下一步将在此区域初始化地图、底图和业务图层。</p>
      </div>
      <span class="map-stage__coord">中心 {{ mapStore.center[0] }}, {{ mapStore.center[1] }}</span>
      <span class="map-stage__zoom">Zoom {{ mapStore.zoom }}</span>
    </div>
  </section>
</template>

<style scoped>
.map-stage {
  position: relative;
  overflow: hidden;
  min-height: 420px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background:
    radial-gradient(circle at 30% 30%, rgb(67 173 245 / 14%), transparent 28%),
    linear-gradient(90deg, rgb(90 126 151 / 18%) 1px, transparent 1px),
    linear-gradient(rgb(90 126 151 / 18%) 1px, transparent 1px), #0d141b;
  background-size:
    auto,
    48px 48px,
    48px 48px,
    auto;
}

.map-stage__toolbar {
  position: absolute;
  z-index: 1;
  top: 14px;
  left: 14px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(16 20 24 / 88%);
}

.map-stage__grid {
  position: relative;
  display: grid;
  min-height: inherit;
  place-items: center;
  padding: 24px;
}

.map-stage__center {
  max-width: 320px;
  text-align: center;
}

.map-stage__center :deep(.n-icon) {
  color: #43adf5;
}

.map-stage__center h2 {
  margin: 12px 0 0;
  color: #f5f8fb;
  font-size: 22px;
}

.map-stage__center p {
  margin: 8px 0 0;
  color: #91a4b7;
  font-size: 13px;
  line-height: 1.6;
}

.map-stage__coord,
.map-stage__zoom {
  position: absolute;
  bottom: 14px;
  padding: 6px 9px;
  border: 1px solid #28323d;
  border-radius: 6px;
  color: #9fb1c3;
  background: rgb(16 20 24 / 82%);
  font-size: 12px;
}

.map-stage__coord {
  left: 14px;
}

.map-stage__zoom {
  right: 14px;
}
</style>
