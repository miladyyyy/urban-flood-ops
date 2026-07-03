<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import Geometry from 'ol/geom/Geometry'
import Polygon from 'ol/geom/Polygon'
import VectorLayer from 'ol/layer/Vector'
import DoubleClickZoom from 'ol/interaction/DoubleClickZoom'
import Draw, { createBox } from 'ol/interaction/Draw'
import DragPan from 'ol/interaction/DragPan'
import { toLonLat } from 'ol/proj'
import VectorSource from 'ol/source/Vector'
import { Fill, Stroke, Style, Text } from 'ol/style'
import { NButton, NIcon, NRadioButton, NRadioGroup, NTooltip } from 'naive-ui'
import { CheckmarkOutline } from '@vicons/ionicons5'
import { SelectObjectSkewEdit20Filled } from '@vicons/fluent'

import { WUHAN_CENTER } from '@/data/mockFloodData'
import { useFloodStore } from '@/stores/flood'
import { useMapStore, type LayerVisibility } from '@/stores/map'
import type { Coordinate, RiskArea, RiskLevel } from '@/types/flood'

type DrawShape = 'box' | 'polygon' | 'freehand'

const props = defineProps<{
  map: Map | null
  draftLayer: VectorLayer<VectorSource> | null
}>()

const emit = defineEmits<{
  beforeStart: []
  activeChange: [active: boolean]
  submitted: [areas: RiskArea[]]
}>()

const floodStore = useFloodStore()
const mapStore = useMapStore()

let drawInteraction: Draw | null = null
let drawingLayerSnapshot: LayerVisibility | null = null

const isEditing = ref(false)
const selectedRiskLevel = ref<RiskLevel>('moderate')
const selectedDrawShape = ref<DrawShape>('polygon')
const selectedDraftId = ref<string | null>(null)
const draftCount = ref(0)

const riskColorMap: Record<RiskLevel, string> = {
  minor: '#2aa7ff',
  moderate: '#f5d33f',
  severe: '#ff8a32',
  critical: '#f05b5b',
}

const riskLevelOptions: Array<{ label: string; value: RiskLevel }> = [
  { label: '一般', value: 'minor' },
  { label: '较重', value: 'moderate' },
  { label: '严重', value: 'severe' },
  { label: '危急', value: 'critical' },
]

const drawShapeOptions: Array<{ label: string; value: DrawShape }> = [
  { label: '矩形', value: 'box' },
  { label: '多边形', value: 'polygon' },
  { label: '任意', value: 'freehand' },
]

const drawHelpText = computed(() => {
  if (selectedDrawShape.value === 'box') {
    return '拖拽绘制矩形范围'
  }

  if (selectedDrawShape.value === 'freehand') {
    return '按住拖拽绘制任意范围'
  }

  return '单击添加边界点，双击完成单个图形'
})

function createText(label: string, offsetY: number) {
  return new Text({
    text: label,
    offsetY,
    font: '12px sans-serif',
    fill: new Fill({ color: '#f5f8fb' }),
    stroke: new Stroke({ color: 'rgba(16, 20, 24, 0.88)', width: 4 }),
  })
}

function createDraftRiskStyle(level: RiskLevel, selected = false) {
  const color = riskColorMap[level]

  return new Style({
    fill: new Fill({ color: `${color}${selected ? '66' : '40'}` }),
    stroke: new Stroke({
      color: selected ? '#ffffff' : color,
      width: selected ? 4 : 2,
      lineDash: selected ? undefined : [8, 6],
    }),
    text: createText(selected ? '待上报' : '草稿', 0),
  })
}

function setDrawNavigationEnabled(enabled: boolean) {
  props.map?.getInteractions().forEach((interaction) => {
    if (interaction instanceof DragPan || interaction instanceof DoubleClickZoom) {
      interaction.setActive(enabled)
    }
  })
}

function applyLayerFocus() {
  if (!drawingLayerSnapshot) {
    // 编辑时只保留风险区和草稿层，减少误点其他业务图层的可能。
    drawingLayerSnapshot = { ...mapStore.layerVisibility }
  }

  mapStore.setLayerVisibility({
    ...mapStore.layerVisibility,
    monitoringStations: false,
    riskAreas: true,
    rescueTeams: false,
    drainageFacilities: false,
    rainfallHeatmap: false,
  })
}

function restoreLayerVisibility(keepRiskLayerVisible = false) {
  if (!drawingLayerSnapshot) {
    return
  }

  // 上报成功后通常需要看到新积水区，因此可强制保留风险区图层可见。
  mapStore.setLayerVisibility({
    ...drawingLayerSnapshot,
    riskAreas: keepRiskLayerVisible ? true : drawingLayerSnapshot.riskAreas,
  })
  drawingLayerSnapshot = null
}

function normalizeDrawnCoordinates(geometry: Polygon): Coordinate[] {
  const ring = geometry.getCoordinates()[0] ?? []
  const coordinates = ring.map((coordinate) => {
    const lonLat = toLonLat(coordinate)
    const longitude = lonLat[0] ?? WUHAN_CENTER[0]
    const latitude = lonLat[1] ?? WUHAN_CENTER[1]

    return [Number(longitude.toFixed(6)), Number(latitude.toFixed(6))] as Coordinate
  })
  const first = coordinates[0]
  const last = coordinates[coordinates.length - 1]

  if (first && last && (first[0] !== last[0] || first[1] !== last[1])) {
    // 后端和回显逻辑按闭合面处理，手动补齐首尾点可以兼容不同绘制方式。
    coordinates.push([...first])
  }

  return coordinates
}

function estimateImpact(coordinates: Coordinate[]) {
  const source = coordinates.slice(0, -1)

  if (source.length === 0) {
    return { affectedArea: 0.2, affectedPopulation: 170 }
  }

  const longitudes = source.map((coordinate) => coordinate[0])
  const latitudes = source.map((coordinate) => coordinate[1])
  const minLongitude = Math.min(...longitudes)
  const maxLongitude = Math.max(...longitudes)
  const minLatitude = Math.min(...latitudes)
  const maxLatitude = Math.max(...latitudes)
  const centerLatitude = (minLatitude + maxLatitude) / 2
  // 经度实际距离随纬度变化，按中心纬度修正后比直接按 111km 估算更接近武汉场景。
  const widthKm =
    Math.abs(maxLongitude - minLongitude) * 111 * Math.cos((centerLatitude * Math.PI) / 180)
  const heightKm = Math.abs(maxLatitude - minLatitude) * 111
  const affectedArea = Math.max(0.2, Number((widthKm * heightKm * 0.62).toFixed(1)))

  return {
    affectedArea,
    affectedPopulation: Math.round(affectedArea * 850),
  }
}

function formatReportTime() {
  const now = new Date()
  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-')
  const time = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
  ].join(':')

  return `${date} ${time}`
}

function createUserRiskArea(
  coordinates: Coordinate[],
  level: RiskLevel,
  batchOffset: number,
): RiskArea {
  const nextIndex =
    floodStore.riskAreas.filter((area) => area.createdByUser || area.id.startsWith('user-risk-'))
      .length +
    batchOffset +
    1
  const { affectedArea, affectedPopulation } = estimateImpact(coordinates)

  return {
    id: `user-risk-${Date.now()}-${nextIndex}`,
    kind: 'risk-area',
    name: `人工上报${riskLevelOptions.find((option) => option.value === level)?.label ?? ''}积水区-${nextIndex}`,
    district: '现场上报',
    level,
    coordinates,
    affectedArea,
    affectedPopulation,
    reportedAt: formatReportTime(),
    source: 'field-report',
    disposalStatus: 'reported',
    createdByUser: true,
  }
}

function updateDraftCount() {
  draftCount.value = props.draftLayer?.getSource()?.getFeatures().length ?? 0
}

function refreshDraftStyles() {
  // 草稿图形的选中态只体现在样式上，业务数据在点击“确定上报”后才正式写入 store。
  props.draftLayer
    ?.getSource()
    ?.getFeatures()
    .forEach((feature) => {
      const level =
        (feature.get('draftRiskLevel') as RiskLevel | undefined) ?? selectedRiskLevel.value
      const id = feature.get('draftRiskId') as string | undefined

      feature.setStyle(createDraftRiskStyle(level, Boolean(id && id === selectedDraftId.value)))
    })
}

function findDraftFeatureAtPixel(pixel: number[]) {
  if (!props.map || !props.draftLayer) {
    return null
  }

  // 只在草稿图层内命中，避免编辑模式下点到正式积水区导致误删。
  return (
    props.map.forEachFeatureAtPixel(pixel, (feature) => feature as Feature<Geometry>, {
      layerFilter: (layer) => layer === props.draftLayer,
    }) ?? null
  )
}

function selectDraftFeature(feature: Feature<Geometry> | null) {
  selectedDraftId.value = feature?.get('draftRiskId') ?? null
  refreshDraftStyles()
}

function deleteSelectedDraft() {
  const source = props.draftLayer?.getSource()
  const selectedId = selectedDraftId.value

  if (!source || !selectedId) {
    return
  }

  const feature = source
    .getFeatures()
    .find((candidate) => candidate.get('draftRiskId') === selectedId)

  if (feature) {
    source.removeFeature(feature)
  }

  selectedDraftId.value = null
  updateDraftCount()
}

function clearDrafts() {
  props.draftLayer?.getSource()?.clear()
  selectedDraftId.value = null
  updateDraftCount()
}

function removeDrawInteraction() {
  if (drawInteraction && props.map) {
    props.map.removeInteraction(drawInteraction)
  }

  drawInteraction = null
}

function createDrawInteraction() {
  const source = props.draftLayer?.getSource()

  if (!props.map || !source) {
    return
  }

  removeDrawInteraction()
  drawInteraction = new Draw({
    source,
    type: selectedDrawShape.value === 'box' ? 'Circle' : 'Polygon',
    freehand: selectedDrawShape.value === 'freehand',
    geometryFunction: selectedDrawShape.value === 'box' ? createBox() : undefined,
    // 点到已有草稿时用于选择，不再触发新一笔绘制。
    condition: (event) => !findDraftFeatureAtPixel(event.pixel),
  })

  drawInteraction.on('drawend', (event) => {
    const geometry = event.feature.getGeometry()

    if (!(geometry instanceof Polygon)) {
      return
    }

    const coordinates = normalizeDrawnCoordinates(geometry)

    if (coordinates.length < 4) {
      source.removeFeature(event.feature)
      return
    }

    const draftId = `draft-risk-${Date.now()}`
    // 草稿 feature 暂存 id 和等级，允许同一编辑会话内连续绘制多个不同严重程度区域。
    event.feature.set('draftRiskId', draftId)
    event.feature.set('draftRiskLevel', selectedRiskLevel.value)
    event.feature.setStyle(createDraftRiskStyle(selectedRiskLevel.value, true))
    selectedDraftId.value = draftId
    // 等 Draw 完成 source 写入后再统计数量并刷新选中样式。
    window.setTimeout(() => {
      updateDraftCount()
      refreshDraftStyles()
    })
  })

  props.map.addInteraction(drawInteraction)
}

function startEditing() {
  if (!props.map || !props.draftLayer) {
    return
  }

  // beforeStart 由 MapStage 统一关闭空间选择、轨迹播放等互斥地图交互。
  emit('beforeStart')
  applyLayerFocus()
  clearDrafts()
  isEditing.value = true
  emit('activeChange', true)
  setDrawNavigationEnabled(false)
  createDrawInteraction()
}

function stopEditing(keepRiskLayerVisible = false, clearDraft = true) {
  isEditing.value = false
  emit('activeChange', false)
  removeDrawInteraction()
  setDrawNavigationEnabled(true)
  restoreLayerVisibility(keepRiskLayerVisible)

  if (clearDraft) {
    // 取消或提交后清空草稿层，避免下次进入编辑模式看到旧图形。
    clearDrafts()
  }
}

function toggleEditing() {
  if (isEditing.value) {
    stopEditing(false, true)
    return
  }

  startEditing()
}

function submitDrafts() {
  const features = props.draftLayer?.getSource()?.getFeatures() ?? []

  if (features.length === 0) {
    stopEditing(false, true)
    return
  }

  const createdAreas = features
    .map((feature, index) => {
      const geometry = feature.getGeometry()
      const level =
        (feature.get('draftRiskLevel') as RiskLevel | undefined) ?? selectedRiskLevel.value

      if (!(geometry instanceof Polygon)) {
        return null
      }

      const coordinates = normalizeDrawnCoordinates(geometry)
      // 至少需要三点加闭合点才是有效面。
      return coordinates.length >= 4 ? createUserRiskArea(coordinates, level, index) : null
    })
    .filter((area): area is RiskArea => Boolean(area))

  stopEditing(true, true)
  emit('submitted', createdAreas)
}

function handleMapClick(event: { pixel: number[] }) {
  if (!isEditing.value) {
    return
  }

  // 普通点击用于选择草稿图形，删除按钮只删除当前选中的草稿。
  selectDraftFeature(findDraftFeatureAtPixel(event.pixel))
}

watch(
  () => selectedDrawShape.value,
  () => {
    if (isEditing.value) {
      // 绘制形状变更后，旧 Draw interaction 不会自动更新配置，需要重建。
      createDrawInteraction()
    }
  },
)

onBeforeUnmount(() => {
  stopEditing(false, true)
})

defineExpose({
  handleMapClick,
  stopEditing,
})
</script>

<template>
  <n-tooltip trigger="hover">
    <template #trigger>
      <n-button
        quaternary
        circle
        size="small"
        :type="isEditing ? 'primary' : 'default'"
        @click="toggleEditing"
      >
        <template #icon>
          <n-icon>
            <SelectObjectSkewEdit20Filled />
          </n-icon>
        </template>
      </n-button>
    </template>
    {{ isEditing ? '取消积水区编辑' : '绘制积水区' }}
  </n-tooltip>

  <Teleport defer to="#risk-draw-editor-target">
    <div v-if="isEditing" class="risk-draw-editor">
      <strong>绘制积水区</strong>
      <span>{{ drawHelpText }}</span>

      <div class="risk-draw-editor__field">
        <span class="risk-draw-editor__label">形状</span>
        <n-radio-group
          v-model:value="selectedDrawShape"
          size="small"
          class="risk-draw-editor__segmented"
        >
          <n-radio-button
            v-for="option in drawShapeOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </n-radio-button>
        </n-radio-group>
      </div>

      <div class="risk-draw-editor__field">
        <span class="risk-draw-editor__label">严重等级</span>
        <n-radio-group
          v-model:value="selectedRiskLevel"
          size="small"
          class="risk-draw-editor__segmented"
        >
          <n-radio-button
            v-for="option in riskLevelOptions"
            :key="option.value"
            :value="option.value"
          >
            {{ option.label }}
          </n-radio-button>
        </n-radio-group>
      </div>

      <div class="risk-draw-editor__actions">
        <span>{{ draftCount }} 个待上报</span>
        <n-button
          size="tiny"
          type="error"
          secondary
          :disabled="!selectedDraftId"
          @click="deleteSelectedDraft"
        >
          删除所选
        </n-button>
        <n-button
          size="tiny"
          type="primary"
          secondary
          :disabled="draftCount === 0"
          @click="submitDrafts"
        >
          <template #icon>
            <n-icon>
              <CheckmarkOutline />
            </n-icon>
          </template>
          确定上报
        </n-button>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.risk-draw-editor {
  position: absolute;
  z-index: 1;
  top: 72px;
  left: 14px;
  max-width: min(390px, calc(100% - 28px));
  padding: 10px 12px;
  border: 1px solid #1f9cf0;
  border-radius: 8px;
  background: rgb(16 32 45 / 90%);
  backdrop-filter: blur(8px);
}

.risk-draw-editor strong,
.risk-draw-editor > span {
  display: block;
}

.risk-draw-editor strong {
  color: #f5f8fb;
  font-size: 13px;
}

.risk-draw-editor > span {
  margin-top: 3px;
  color: #9cd7ff;
  font-size: 12px;
}

.risk-draw-editor__field {
  display: grid;
  gap: 6px;
  margin-top: 10px;
}

.risk-draw-editor__label {
  color: #9fb1c3;
  font-size: 12px;
  line-height: 1;
}

.risk-draw-editor__segmented {
  display: flex;
  flex-wrap: wrap;
  column-gap: 0;
  row-gap: 6px;
}

.risk-draw-editor__segmented :deep(.n-radio-button) {
  padding: 0 10px;
}

.risk-draw-editor__actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 9px;
}

.risk-draw-editor__actions span {
  margin-right: auto;
  color: #9fb1c3;
  font-size: 12px;
}
</style>
