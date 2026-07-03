<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import LineString from 'ol/geom/LineString'
import Point from 'ol/geom/Point'
import VectorLayer from 'ol/layer/Vector'
import { fromLonLat } from 'ol/proj'
import VectorSource from 'ol/source/Vector'
import { Fill, Icon, Stroke, Style, Text } from 'ol/style'
import { NButton, NIcon, NTooltip } from 'naive-ui'
import { CloseOutline, RefreshOutline } from '@vicons/ionicons5'

import { WUHAN_CENTER } from '@/data/mockFloodData'
import { useFloodStore } from '@/stores/flood'
import { useMapStore, type LayerVisibility } from '@/stores/map'
import type { Coordinate, RescueTeam, RiskArea } from '@/types/flood'

export type TrajectoryPlaybackStatus =
  | 'idle'
  | 'ready'
  | 'playing'
  | 'paused'
  | 'finished'
  | 'unavailable'

const props = defineProps<{
  map: Map | null
}>()

const emit = defineEmits<{
  stateChange: [status: TrajectoryPlaybackStatus]
}>()

const floodStore = useFloodStore()
const mapStore = useMapStore()

let trajectoryLayer: VectorLayer<VectorSource> | null = null
let trajectoryFrameId: number | null = null
let lastTrajectoryFrameTime = 0
let layerVisibilitySnapshot: LayerVisibility | null = null

const trajectoryProgress = defineModel<number>('progress', { default: 0 })
const trajectoryStatus = defineModel<TrajectoryPlaybackStatus>('status', { default: 'idle' })
const activeTrajectoryTeamId = defineModel<string | null>('teamId', { default: null })
const activeTrajectoryTargetId = defineModel<string | null>('targetId', { default: null })
const isPanelVisible = ref(false)
const trajectoryDuration = 6200

const activeTrajectoryTeam = computed(() =>
  activeTrajectoryTeamId.value
    ? (floodStore.findEntity('rescue-team', activeTrajectoryTeamId.value) as RescueTeam | null)
    : null,
)

const activeTrajectoryTarget = computed(() =>
  activeTrajectoryTargetId.value
    ? (floodStore.findEntity('risk-area', activeTrajectoryTargetId.value) as RiskArea | null)
    : null,
)

const hasAvailableTrajectoryTask = computed(() => Boolean(resolveTrajectoryTask()))

const toolbarStatus = computed<TrajectoryPlaybackStatus>(() => {
  if (trajectoryStatus.value === 'idle' && !hasAvailableTrajectoryTask.value) {
    return 'unavailable'
  }

  return trajectoryStatus.value
})

const canReset = computed(
  () => Boolean(activeTrajectoryTeam.value && activeTrajectoryTarget.value) || hasAvailableTrajectoryTask.value,
)

const trajectoryStateLabel = computed(() => {
  const status = toolbarStatus.value

  if (status === 'playing') {
    return '回放中'
  }

  if (status === 'paused') {
    return '已暂停'
  }

  if (status === 'finished') {
    return '已完成'
  }

  if (status === 'ready') {
    return '待播放'
  }

  if (status === 'unavailable') {
    return '暂无可回放任务'
  }

  return '待选择任务'
})

const trajectoryStatusText = computed(() => {
  if (!activeTrajectoryTeam.value || !activeTrajectoryTarget.value) {
    return trajectoryStateLabel.value
  }

  const percent = Math.round(trajectoryProgress.value * 100)
  return `${activeTrajectoryTeam.value.name} → ${activeTrajectoryTarget.value.name} · ${trajectoryStateLabel.value} · ${percent}%`
})

function applyLayerFocus() {
  if (!layerVisibilitySnapshot) {
    // 轨迹回放是专项视图，先保存用户图层配置，结束或关闭时完整恢复。
    layerVisibilitySnapshot = { ...mapStore.layerVisibility }
  }

  mapStore.setLayerVisibility({
    ...mapStore.layerVisibility,
    monitoringStations: false,
    riskAreas: true,
    rescueTeams: true,
    drainageFacilities: false,
    rainfallHeatmap: false,
  })
}

function restoreLayerVisibility() {
  if (!layerVisibilitySnapshot) {
    return
  }

  mapStore.setLayerVisibility(layerVisibilitySnapshot)
  layerVisibilitySnapshot = null
}

function createText(label: string, offsetY: number) {
  return new Text({
    text: label,
    offsetY,
    font: '12px sans-serif',
    fill: new Fill({ color: '#f5f8fb' }),
    stroke: new Stroke({ color: 'rgba(16, 20, 24, 0.88)', width: 4 }),
  })
}

function createTrajectoryRouteStyle() {
  return new Style({
    stroke: new Stroke({
      color: 'rgba(156, 215, 255, 0.46)',
      width: 5,
      lineDash: [10, 8],
    }),
  })
}

function createTrajectoryProgressStyle() {
  return new Style({
    stroke: new Stroke({
      color: '#43adf5',
      width: 6,
    }),
  })
}

function createTrajectoryVehicleStyle() {
  return new Style({
    image: new Icon({
      src: `data:image/svg+xml;utf8,${encodeURIComponent(`
        <svg xmlns="http://www.w3.org/2000/svg" width="38" height="48" viewBox="0 0 38 48" fill="none">
          <path d="M19 3 29 9c2 1.2 3 3.3 3 5.6v22.8c0 2.3-1.5 4.3-3.7 5L19 45l-9.3-2.6A5.2 5.2 0 0 1 6 37.4V14.6C6 12.3 7.2 10.2 9 9l10-6Z" fill="#F5D33F" stroke="#FFFFFF" stroke-width="2.4" stroke-linejoin="round"/>
          <path d="M11 15.5 19 11l8 4.5v7H11v-7Z" fill="#173247" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M11 29h16v8.5L19 40l-8-2.5V29Z" fill="#FFE56A" stroke="#FFFFFF" stroke-width="1.4" stroke-linejoin="round"/>
          <path d="M19 5.8v7.8" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round"/>
          <path d="M15 25h8" stroke="#F05B5B" stroke-width="3" stroke-linecap="round"/>
          <path d="M9 17v6M29 17v6M9 31v5M29 31v5" stroke="#101418" stroke-width="3" stroke-linecap="round"/>
          <path d="M15 33h8" stroke="#173247" stroke-width="2" stroke-linecap="round"/>
        </svg>
      `)}`,
      anchor: [0.5, 0.5],
      scale: 0.82,
    }),
    text: createText('救援车', -28),
  })
}

function getRiskAreaCenter(area: RiskArea): Coordinate {
  const coordinates = area.coordinates.slice(0, -1)
  const source = coordinates.length > 0 ? coordinates : area.coordinates
  const totals = source.reduce(
    (accumulator, coordinate) => ({
      longitude: accumulator.longitude + coordinate[0],
      latitude: accumulator.latitude + coordinate[1],
    }),
    { longitude: 0, latitude: 0 },
  )

  return [
    Number((totals.longitude / source.length).toFixed(6)),
    Number((totals.latitude / source.length).toFixed(6)),
  ]
}

function findTrajectoryTeam() {
  // 优先回放用户当前选中的救援队；未选中时取第一支存在目标险情的队伍。
  const selectedTeam =
    floodStore.selectedEntity?.kind === 'rescue-team'
      ? (floodStore.selectedEntityDetail as RescueTeam | null)
      : null

  if (selectedTeam?.targetRiskAreaId) {
    return selectedTeam
  }

  return floodStore.filteredRescueTeams.find((team) => team.targetRiskAreaId) ?? null
}

function resolveTrajectoryTask() {
  const team = findTrajectoryTeam()
  const target = team?.targetRiskAreaId
    ? (floodStore.findEntity('risk-area', team.targetRiskAreaId) as RiskArea | null)
    : null

  return team && target ? { team, target } : null
}

function hasSelectedTrajectoryTaskChanged() {
  // 播放过程中用户切换到另一支救援队时，下次播放应切换到新任务。
  return (
    floodStore.selectedEntity?.kind === 'rescue-team' &&
    floodStore.selectedEntity.id !== activeTrajectoryTeamId.value &&
    Boolean((floodStore.selectedEntityDetail as RescueTeam | null)?.targetRiskAreaId)
  )
}

function createTrajectoryCoordinates(team: RescueTeam, target: RiskArea): Coordinate[] {
  const targetCenter = getRiskAreaCenter(target)
  const [startLongitude, startLatitude] = team.position
  const [endLongitude, endLatitude] = targetCenter
  const deltaLongitude = endLongitude - startLongitude
  const deltaLatitude = endLatitude - startLatitude

  return Array.from({ length: 12 }, (_, index) => {
    const rate = index / 11
    // 给直线插值增加轻微弯曲，让回放路径更像道路行进而不是机械连线。
    const bend = Math.sin(Math.PI * rate) * 0.01
    const longitude = startLongitude + deltaLongitude * rate - deltaLatitude * bend
    const latitude = startLatitude + deltaLatitude * rate + deltaLongitude * bend

    return [Number(longitude.toFixed(6)), Number(latitude.toFixed(6))]
  })
}

function getTrajectoryPointAtProgress(coordinates: Coordinate[], progress: number): Coordinate {
  if (coordinates.length < 2) {
    return coordinates[0] ?? [...WUHAN_CENTER]
  }

  const normalizedProgress = Math.min(Math.max(progress, 0), 1)
  // 将 0-1 的播放进度映射到分段折线，并在当前线段内做线性插值。
  const segmentCount = coordinates.length - 1
  const rawIndex = normalizedProgress * segmentCount
  const segmentIndex = Math.min(Math.floor(rawIndex), segmentCount - 1)
  const segmentProgress = rawIndex - segmentIndex
  const start = coordinates[segmentIndex] ?? coordinates[0]!
  const end = coordinates[segmentIndex + 1] ?? coordinates[coordinates.length - 1] ?? start

  return [
    Number((start[0] + (end[0] - start[0]) * segmentProgress).toFixed(6)),
    Number((start[1] + (end[1] - start[1]) * segmentProgress).toFixed(6)),
  ]
}

function syncTrajectoryLayer() {
  const source = trajectoryLayer?.getSource()
  const team = activeTrajectoryTeam.value
  const target = activeTrajectoryTarget.value

  if (!source) {
    return
  }

  source.clear()

  if (!team || !target) {
    return
  }

  const routeCoordinates = createTrajectoryCoordinates(team, target)
  const currentCoordinate = getTrajectoryPointAtProgress(routeCoordinates, trajectoryProgress.value)
  const visiblePointCount = Math.max(1, Math.floor(trajectoryProgress.value * (routeCoordinates.length - 1)))
  const progressCoordinates = routeCoordinates.slice(0, visiblePointCount + 1)
  // 进度线额外追加当前插值点，避免车辆位于两个采样点之间时蓝线断在后方。
  progressCoordinates.push(currentCoordinate)

  const routeFeature = new Feature({
    geometry: new LineString(routeCoordinates.map((coordinate) => fromLonLat(coordinate))),
  })
  const progressFeature = new Feature({
    geometry: new LineString(progressCoordinates.map((coordinate) => fromLonLat(coordinate))),
  })
  const vehicleFeature = new Feature({
    geometry: new Point(fromLonLat(currentCoordinate)),
  })

  routeFeature.setStyle(createTrajectoryRouteStyle())
  progressFeature.setStyle(createTrajectoryProgressStyle())
  vehicleFeature.setStyle(createTrajectoryVehicleStyle())
  source.addFeatures([routeFeature, progressFeature, vehicleFeature])
}

function stopTrajectoryFrame() {
  lastTrajectoryFrameTime = 0

  if (trajectoryFrameId !== null) {
    window.cancelAnimationFrame(trajectoryFrameId)
    trajectoryFrameId = null
  }
}

function prepareTrajectoryTask() {
  const task = resolveTrajectoryTask()

  if (!task) {
    clearPlayback('unavailable')
    return false
  }

  activeTrajectoryTeamId.value = task.team.id
  activeTrajectoryTargetId.value = task.target.id
  isPanelVisible.value = true
  applyLayerFocus()

  // 准备阶段只建立任务和图层，不自动播放，方便重置后停在起点等待用户确认。
  if (trajectoryStatus.value === 'idle' || trajectoryStatus.value === 'unavailable') {
    trajectoryStatus.value = 'ready'
  }

  syncTrajectoryLayer()
  return true
}

function clearPlayback(nextStatus: TrajectoryPlaybackStatus = 'idle') {
  stopTrajectoryFrame()
  trajectoryLayer?.getSource()?.clear()
  // 清空轨迹时恢复被专项回放隐藏的图层。
  restoreLayerVisibility()
  trajectoryProgress.value = 0
  activeTrajectoryTeamId.value = null
  activeTrajectoryTargetId.value = null
  trajectoryStatus.value = nextStatus
}

function finishPlayback() {
  stopTrajectoryFrame()
  trajectoryProgress.value = 1
  trajectoryStatus.value = 'finished'
  syncTrajectoryLayer()
}

function stepTrajectory(timestamp: number) {
  if (trajectoryStatus.value !== 'playing') {
    return
  }

  if (!lastTrajectoryFrameTime) {
    // 第一帧只记录时间基准，避免从 0 到首帧间隔造成进度突跳。
    lastTrajectoryFrameTime = timestamp
  }

  const elapsed = timestamp - lastTrajectoryFrameTime
  lastTrajectoryFrameTime = timestamp
  trajectoryProgress.value = Math.min(trajectoryProgress.value + elapsed / trajectoryDuration, 1)
  syncTrajectoryLayer()

  if (trajectoryProgress.value >= 1) {
    finishPlayback()
    return
  }

  trajectoryFrameId = window.requestAnimationFrame(stepTrajectory)
}

function playPlayback() {
  if (trajectoryStatus.value === 'playing') {
    return
  }

  isPanelVisible.value = true

  if (trajectoryStatus.value === 'finished') {
    trajectoryProgress.value = 0
  }

  if (
    hasSelectedTrajectoryTaskChanged() ||
    !activeTrajectoryTeam.value ||
    !activeTrajectoryTarget.value ||
    trajectoryStatus.value === 'idle' ||
    trajectoryStatus.value === 'unavailable' ||
    trajectoryStatus.value === 'finished'
  ) {
    // idle、完成、任务切换或目标丢失时重新解析当前可播放任务。
    if (!prepareTrajectoryTask()) {
      return
    }
  }

  if (trajectoryProgress.value >= 1) {
    trajectoryProgress.value = 0
    syncTrajectoryLayer()
  }

  stopTrajectoryFrame()
  applyLayerFocus()
  trajectoryStatus.value = 'playing'
  trajectoryFrameId = window.requestAnimationFrame(stepTrajectory)
}

function pausePlayback(nextStatus: TrajectoryPlaybackStatus = 'paused') {
  const canPause =
    trajectoryStatus.value === 'playing' ||
    trajectoryStatus.value === 'paused' ||
    trajectoryStatus.value === 'ready' ||
    trajectoryStatus.value === 'finished'

  stopTrajectoryFrame()

  if (!canPause) {
    return
  }

  // 暂停不恢复图层焦点，方便用户继续查看当前回放上下文。
  trajectoryStatus.value = nextStatus
}

function resetPlayback() {
  stopTrajectoryFrame()
  isPanelVisible.value = true

  if (
    hasSelectedTrajectoryTaskChanged() ||
    !activeTrajectoryTeam.value ||
    !activeTrajectoryTarget.value
  ) {
    trajectoryProgress.value = 0

    if (!prepareTrajectoryTask()) {
      return
    }
  }

  trajectoryProgress.value = 0
  trajectoryStatus.value = 'ready'
  applyLayerFocus()
  syncTrajectoryLayer()
}

function togglePlayback() {
  if (trajectoryStatus.value === 'playing') {
    pausePlayback()
    return
  }

  playPlayback()
}

function closePlayback() {
  clearPlayback()
  isPanelVisible.value = false
}

function createTrajectoryLayer(nextMap: Map) {
  if (trajectoryLayer) {
    return
  }

  // 轨迹层位于业务层之上、选择和 hover 覆盖层之下，避免遮挡空间选择结果。
  trajectoryLayer = new VectorLayer({
    source: new VectorSource(),
    zIndex: 80,
  })
  nextMap.addLayer(trajectoryLayer)
  syncTrajectoryLayer()
}

function disposeTrajectoryLayer(currentMap?: Map | null) {
  if (!trajectoryLayer) {
    return
  }

  currentMap?.removeLayer(trajectoryLayer)
  trajectoryLayer = null
}

watch(
  () => props.map,
  (nextMap, previousMap) => {
    // 全屏、热更新或组件重建时可能替换 map 实例，图层要跟随迁移。
    disposeTrajectoryLayer(previousMap)

    if (nextMap) {
      createTrajectoryLayer(nextMap)
    }
  },
  { immediate: true },
)

watch(
  () => toolbarStatus.value,
  () => {
    emit('stateChange', toolbarStatus.value)
  },
  { immediate: true },
)

watch(
  () => [floodStore.rescueTeams, floodStore.riskAreas],
  () => {
    // 业务数据变动后校验当前任务仍然有效，比如目标险情被删除或队伍改派。
    if (!activeTrajectoryTeamId.value && !activeTrajectoryTargetId.value) {
      if (trajectoryStatus.value === 'unavailable' && hasAvailableTrajectoryTask.value) {
        trajectoryStatus.value = 'idle'
      }

      return
    }

    const team = activeTrajectoryTeam.value
    const target = activeTrajectoryTarget.value

    if (!team || !target || team.targetRiskAreaId !== target.id) {
      clearPlayback(hasAvailableTrajectoryTask.value ? 'idle' : 'unavailable')
      return
    }

    syncTrajectoryLayer()
  },
  { deep: true },
)

onBeforeUnmount(() => {
  clearPlayback()
  disposeTrajectoryLayer(props.map)
})

defineExpose({
  clearPlayback,
  closePlayback,
  pausePlayback,
  resetPlayback,
  togglePlayback,
})
</script>

<template>
  <div v-if="isPanelVisible && activeTrajectoryTeam" class="trajectory-playback">
    <header class="trajectory-playback__header">
      <div>
        <strong>轨迹回放</strong>
      </div>
      <div class="trajectory-playback__actions">
        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button
              quaternary
              circle
              size="tiny"
              :disabled="!canReset"
              @click="resetPlayback"
            >
              <template #icon>
                <n-icon>
                  <RefreshOutline />
                </n-icon>
              </template>
            </n-button>
          </template>
          重置轨迹
        </n-tooltip>

        <n-tooltip trigger="hover">
          <template #trigger>
            <n-button quaternary circle size="tiny" @click="closePlayback">
              <template #icon>
                <n-icon>
                  <CloseOutline />
                </n-icon>
              </template>
            </n-button>
          </template>
          关闭轨迹回放
        </n-tooltip>
      </div>
    </header>

    <div class="trajectory-playback__status">
      <span>{{ trajectoryStatusText }}</span>
    </div>

    <div class="trajectory-playback__progress">
      <i :style="{ width: `${Math.round(trajectoryProgress * 100)}%` }" />
    </div>
  </div>
</template>

<style scoped>
.trajectory-playback {
  position: absolute;
  z-index: 1;
  left: 14px;
  bottom: 52px;
  width: min(360px, calc(100% - 28px));
  padding: 10px 12px;
  border: 1px solid #31536d;
  border-radius: 8px;
  background: rgb(16 20 24 / 88%);
  backdrop-filter: blur(8px);
}

.trajectory-playback__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.trajectory-playback__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 4px;
}

.trajectory-playback strong,
.trajectory-playback__status span {
  display: block;
}

.trajectory-playback strong {
  color: #f5f8fb;
  font-size: 13px;
}

.trajectory-playback__status span {
  overflow: hidden;
  margin-top: 3px;
  color: #9fb1c3;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.trajectory-playback__progress {
  overflow: hidden;
  height: 5px;
  margin-top: 9px;
  border-radius: 999px;
  background: #243240;
}

.trajectory-playback__progress i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #43adf5;
  transition: width 80ms linear;
}
</style>
