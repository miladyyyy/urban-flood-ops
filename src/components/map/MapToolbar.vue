<script setup lang="ts">
import { computed, nextTick, ref, toRef, watch } from 'vue'
import { useFullscreen } from '@vueuse/core'
import Map from 'ol/Map'
import VectorLayer from 'ol/layer/Vector'
import VectorSource from 'ol/source/Vector'
import { NButton, NIcon, NRadioButton, NRadioGroup, NTooltip } from 'naive-ui'
import {
  ContractOutline,
  ExpandOutline,
  LocateOutline,
  PauseOutline,
  PlayOutline,
  TrashOutline,
} from '@vicons/ionicons5'
import { SelectObject20Filled } from '@vicons/fluent'

import RiskAreaDrawEditor from '@/components/map/RiskAreaDrawEditor.vue'
import { useMapStore, type BaseMapType, type SelectionMode } from '@/stores/map'
import type { RiskArea } from '@/types/flood'

type TrajectoryPlaybackStatus = 'idle' | 'ready' | 'playing' | 'paused' | 'finished' | 'unavailable'

const props = defineProps<{
  map: Map | null
  draftLayer: VectorLayer<VectorSource> | null
  fullscreenTarget: HTMLElement | null
  trajectoryStatus: TrajectoryPlaybackStatus
  isRiskAreaEditing: boolean
  selectedUserRiskArea: RiskArea | null
}>()

const emit = defineEmits<{
  locate: []
  toggleSpatialSelection: []
  updateSelectionMode: [mode: SelectionMode]
  riskAreaBeforeStart: []
  riskAreaActiveChange: [active: boolean]
  riskAreaSubmitted: [areas: RiskArea[]]
  toggleTrajectory: []
  deleteSelectedUserRiskArea: []
}>()

const mapStore = useMapStore()
const riskAreaDrawEditor = ref<InstanceType<typeof RiskAreaDrawEditor> | null>(null)
const fullscreenTarget = toRef(props, 'fullscreenTarget')
const { isFullscreen, isSupported: isFullscreenSupported, toggle: toggleFullscreen } =
  useFullscreen(fullscreenTarget)

watch(isFullscreen, async () => {
  await nextTick()
  window.setTimeout(() => props.map?.updateSize(), 80)
})

const baseMapOptions: Array<{ label: string; value: BaseMapType }> = [
  { label: '矢量', value: 'vector' },
  { label: '影像', value: 'satellite' },
]

const isTrajectoryPlaying = computed(() => props.trajectoryStatus === 'playing')
const isTrajectoryUnavailable = computed(() => props.trajectoryStatus === 'unavailable')
const trajectoryActionLabel = computed(() => {
  if (props.trajectoryStatus === 'unavailable') {
    return '暂无可回放救援任务'
  }

  if (props.trajectoryStatus === 'playing') {
    return '暂停轨迹回放'
  }

  if (props.trajectoryStatus === 'paused') {
    return '继续轨迹回放'
  }

  if (props.trajectoryStatus === 'finished') {
    return '重新播放救援轨迹'
  }

  return '播放救援轨迹'
})

function stopRiskAreaEditing(keepRiskLayerVisible = false, clearDraft = true) {
  riskAreaDrawEditor.value?.stopEditing(keepRiskLayerVisible, clearDraft)
}

function handleMapClick(event: { pixel: number[] }) {
  riskAreaDrawEditor.value?.handleMapClick(event)
}

defineExpose({
  handleMapClick,
  stopRiskAreaEditing,
})
</script>

<template>
  <div class="map-toolbar">
    <n-radio-group
      :value="mapStore.baseMap"
      size="small"
      @update:value="(value) => mapStore.setBaseMap(value as BaseMapType)"
    >
      <n-radio-button v-for="option in baseMapOptions" :key="option.value" :value="option.value">
        {{ option.label }}
      </n-radio-button>
    </n-radio-group>

    <n-tooltip trigger="hover">
      <template #trigger>
        <n-button quaternary circle size="small" @click="emit('locate')">
          <template #icon>
            <n-icon>
              <LocateOutline />
            </n-icon>
          </template>
        </n-button>
      </template>
      定位至武汉中心
    </n-tooltip>

    <n-tooltip trigger="hover">
      <template #trigger>
        <n-button
          quaternary
          circle
          size="small"
          :disabled="!isFullscreenSupported"
          :type="isFullscreen ? 'primary' : 'default'"
          @click="toggleFullscreen"
        >
          <template #icon>
            <n-icon>
              <ContractOutline v-if="isFullscreen" />
              <ExpandOutline v-else />
            </n-icon>
          </template>
        </n-button>
      </template>
      {{ isFullscreen ? '退出全屏' : '全屏显示' }}
    </n-tooltip>

    <n-tooltip trigger="hover">
      <template #trigger>
        <n-button
          quaternary
          circle
          size="small"
          :type="mapStore.isSelecting ? 'primary' : 'default'"
          @click="emit('toggleSpatialSelection')"
        >
          <template #icon>
            <n-icon>
              <SelectObject20Filled />
            </n-icon>
          </template>
        </n-button>
      </template>
      {{ mapStore.isSelecting ? '退出空间选择' : '空间选择' }}
    </n-tooltip>

    <n-radio-group
      v-if="mapStore.isSelecting || mapStore.selectionGeometry"
      :value="mapStore.selectionMode"
      size="small"
      @update:value="(value) => emit('updateSelectionMode', value as SelectionMode)"
    >
      <n-radio-button value="box">矩形</n-radio-button>
      <n-radio-button value="polygon">多边形</n-radio-button>
    </n-radio-group>

    <RiskAreaDrawEditor
      ref="riskAreaDrawEditor"
      :map="props.map"
      :draft-layer="props.draftLayer"
      @before-start="emit('riskAreaBeforeStart')"
      @active-change="(active) => emit('riskAreaActiveChange', active)"
      @submitted="(areas) => emit('riskAreaSubmitted', areas)"
    />

    <n-tooltip trigger="hover">
      <template #trigger>
        <n-button
          quaternary
          circle
          size="small"
          :disabled="isTrajectoryUnavailable"
          :type="isTrajectoryPlaying ? 'primary' : 'default'"
          @click="emit('toggleTrajectory')"
        >
          <template #icon>
            <n-icon>
              <PauseOutline v-if="isTrajectoryPlaying" />
              <PlayOutline v-else />
            </n-icon>
          </template>
        </n-button>
      </template>
      {{ trajectoryActionLabel }}
    </n-tooltip>

    <n-tooltip v-if="props.selectedUserRiskArea && !props.isRiskAreaEditing" trigger="hover">
      <template #trigger>
        <n-button
          quaternary
          circle
          size="small"
          type="error"
          @click="emit('deleteSelectedUserRiskArea')"
        >
          <template #icon>
            <n-icon>
              <TrashOutline />
            </n-icon>
          </template>
        </n-button>
      </template>
      删除当前绘制积水区
    </n-tooltip>
  </div>
</template>

<style scoped>
.map-toolbar {
  position: absolute;
  z-index: 1;
  top: 14px;
  left: 14px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  padding: 8px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(16 20 24 / 88%);
}
</style>
