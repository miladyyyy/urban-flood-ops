<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import Feature from 'ol/Feature'
import Map from 'ol/Map'
import View from 'ol/View'
import { getCenter as getExtentCenter } from 'ol/extent'
import Geometry from 'ol/geom/Geometry'
import LineString from 'ol/geom/LineString'
import Point from 'ol/geom/Point'
import Polygon from 'ol/geom/Polygon'
import HeatmapLayer from 'ol/layer/Heatmap'
import TileLayer from 'ol/layer/Tile'
import VectorLayer from 'ol/layer/Vector'
import DoubleClickZoom from 'ol/interaction/DoubleClickZoom'
import Draw, { createBox } from 'ol/interaction/Draw'
import DragPan from 'ol/interaction/DragPan'
import { fromLonLat, toLonLat } from 'ol/proj'
import VectorSource from 'ol/source/Vector'
import XYZ from 'ol/source/XYZ'
import { Circle, Fill, Icon, Stroke, Style, Text } from 'ol/style'
import { NButton, NIcon, NRadioButton, NRadioGroup, NTooltip } from 'naive-ui'
import {
  LocateOutline,
  PauseOutline,
  PlayOutline,
  RefreshOutline,
  ScanOutline,
  TrashOutline,
} from '@vicons/ionicons5'

import MapLayerCounts from '@/components/map/MapLayerCounts.vue'
import MapLegend from '@/components/map/MapLegend.vue'
import RiskAreaDrawEditor from '@/components/map/RiskAreaDrawEditor.vue'
import SpatialSelectionOverlay from '@/components/map/SpatialSelectionOverlay.vue'
import { WUHAN_CENTER } from '@/data/mockFloodData'
import { useFloodStore } from '@/stores/flood'
import {
  useMapStore,
  type BaseMapType,
  type LayerVisibility,
  type MapFeatureRef,
  type SelectionMode,
  type SelectionResult,
} from '@/stores/map'
import type {
  Coordinate,
  DrainageFacility,
  MonitoringStation,
  MonitoringStationStatus,
  RescueTeam,
  RescueTeamStatus,
  RiskArea,
  RiskLevel,
} from '@/types/flood'
import { getEntityStatus } from '@/utils/floodLabels'
import {
  dedupeSelectionResults,
  isFeatureInsideSelection,
  isSelectableFeatureKind,
} from '@/utils/spatialQuery'

type MapFeatureKind = 'monitoring-station' | 'risk-area' | 'rescue-team' | 'drainage-facility'

const floodStore = useFloodStore()
const mapStore = useMapStore()
const mapTarget = ref<HTMLElement | null>(null)

const baseMapOptions: Array<{ label: string; value: BaseMapType }> = [
  { label: '矢量', value: 'vector' },
  { label: '影像', value: 'satellite' },
]

let map: Map | null = null
let vectorBaseLayer: TileLayer<XYZ> | null = null
let satelliteBaseLayer: TileLayer<XYZ> | null = null
let monitoringLayer: VectorLayer<VectorSource> | null = null
let riskLayer: VectorLayer<VectorSource> | null = null
let rescueLayer: VectorLayer<VectorSource> | null = null
let drainageLayer: VectorLayer<VectorSource> | null = null
let rainfallHeatmapLayer: HeatmapLayer | null = null
let riskDraftLayer: VectorLayer<VectorSource> | null = null
let selectionLayer: VectorLayer<VectorSource> | null = null
let interactionLayer: VectorLayer<VectorSource> | null = null
let trajectoryLayer: VectorLayer<VectorSource> | null = null
let selectionDrawInteraction: Draw | null = null
let trajectoryFrameId: number | null = null
let lastTrajectoryFrameTime = 0
let spatialSelectionLayerSnapshot: LayerVisibility | null = null

const mapRef = shallowRef<Map | null>(null)
const riskDraftLayerRef = shallowRef<VectorLayer<VectorSource> | null>(null)
const riskAreaDrawEditor = ref<InstanceType<typeof RiskAreaDrawEditor> | null>(null)
const trajectoryProgress = ref(0)
const isTrajectoryPlaying = ref(false)
const isRiskAreaEditing = ref(false)
const activeTrajectoryTeamId = ref<string | null>(null)
const activeTrajectoryTargetId = ref<string | null>(null)
const trajectoryDuration = 6200

const stationColorMap: Record<MonitoringStationStatus, string> = {
  normal: '#35c46f',
  warning: '#f5b53f',
  critical: '#f05b5b',
}

const riskColorMap: Record<RiskLevel, string> = {
  minor: '#2aa7ff',
  moderate: '#f5d33f',
  severe: '#ff8a32',
  critical: '#f05b5b',
}

const teamColorMap: Record<RescueTeamStatus, string> = {
  standby: '#35c46f',
  departed: '#2aa7ff',
  arrived: '#9cd7ff',
  returning: '#a9b8c7',
}

const layerCounts = computed(() => ({
  monitoringStations: floodStore.filteredMonitoringStations.length,
  riskAreas: floodStore.filteredRiskAreas.length,
  rescueTeams: floodStore.filteredRescueTeams.length,
  drainageFacilities: floodStore.filteredDrainageFacilities.length,
}))

const mapInteractionMode = computed(() => {
  if (isRiskAreaEditing.value) {
    return 'risk-area-editing'
  }

  if (mapStore.isSelecting || mapStore.selectionGeometry) {
    return 'spatial-selection'
  }

  return 'normal'
})

const showMapReferencePanels = computed(() => mapInteractionMode.value === 'normal')

const selectedUserRiskArea = computed(() => {
  const entity = floodStore.selectedEntityDetail

  return entity?.kind === 'risk-area' && entity.createdByUser ? entity : null
})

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

const trajectoryStatusText = computed(() => {
  if (!activeTrajectoryTeam.value || !activeTrajectoryTarget.value) {
    return '选择有目标的救援队伍后播放'
  }

  const percent = Math.round(trajectoryProgress.value * 100)
  return `${activeTrajectoryTeam.value.name} → ${activeTrajectoryTarget.value.name} · ${percent}%`
})

function createText(label: string, offsetY: number) {
  // 文本描边保证标签在深色底图、影像底图和半透明面图层上都能读清。
  return new Text({
    text: label,
    offsetY,
    font: '12px sans-serif',
    fill: new Fill({ color: '#f5f8fb' }),
    stroke: new Stroke({ color: 'rgba(16, 20, 24, 0.88)', width: 4 }),
  })
}

function createStationStyle(status: MonitoringStationStatus, label: string) {
  const color = stationColorMap[status]

  return new Style({
    image: new Circle({
      radius: status === 'critical' ? 8 : 7,
      fill: new Fill({ color }),
      stroke: new Stroke({ color: '#ffffff', width: 2 }),
    }),
    text: createText(label, -18),
  })
}

function createRiskStyle(level: RiskLevel, label: string) {
  const color = riskColorMap[level]

  return new Style({
    fill: new Fill({ color: `${color}55` }),
    stroke: new Stroke({ color, width: level === 'critical' ? 3 : 2 }),
    text: createText(label, 0),
  })
}

function createTeamStyle(status: RescueTeamStatus, label: string) {
  const color = teamColorMap[status]

  // 使用内联 SVG 避免额外图片资源，同时可按队伍状态动态改色。
  return new Style({
    image: new Icon({
      src: `data:image/svg+xml;utf8,${encodeURIComponent(`
    <svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="0 0 24 24" fill="none">
      <path
        d="M4 22V3"
        stroke="#D1D5DB"
        stroke-width="2.5"
        stroke-linecap="round"
      />
      <path
        d="M4 4a6 6 0 0 1 4-2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528"
        fill="${color}"
        stroke="#D1D5DB"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />
    </svg>
  `)}`,

      scale: 0.8,
    }),
    text: createText(label, -22),
  })
}

function createDrainagePointStyle(status: DrainageFacility['status'], label: string) {
  const color = status === 'running' ? '#35c46f' : status === 'limited' ? '#f5b53f' : '#f05b5b'

  return new Style({
    image: new Circle({
      radius: 6,
      fill: new Fill({ color }),
      stroke: new Stroke({ color: '#dceeff', width: 2 }),
    }),
    text: createText(label, -16),
  })
}

function createDrainageLineStyle(status: DrainageFacility['status']) {
  const color = status === 'running' ? '#35c46f' : status === 'limited' ? '#f5b53f' : '#f05b5b'

  return new Style({
    stroke: new Stroke({
      color,
      width: 4,
      lineDash: status === 'offline' ? [8, 8] : undefined,
    }),
  })
}

function createSelectionAreaStyle() {
  return new Style({
    fill: new Fill({ color: 'rgba(67, 173, 245, 0.12)' }),
    stroke: new Stroke({
      color: '#43adf5',
      width: 2,
      lineDash: [8, 6],
    }),
  })
}

function createSelectedFeatureStyle(geometry: Geometry) {
  if (geometry instanceof Polygon) {
    return new Style({
      fill: new Fill({ color: 'rgba(67, 173, 245, 0.2)' }),
      stroke: new Stroke({ color: '#9cd7ff', width: 4 }),
    })
  }

  if (geometry instanceof LineString) {
    return new Style({
      stroke: new Stroke({ color: '#9cd7ff', width: 7 }),
    })
  }

  return new Style({
    image: new Circle({
      radius: 11,
      fill: new Fill({ color: 'rgba(67, 173, 245, 0.32)' }),
      stroke: new Stroke({ color: '#ffffff', width: 3 }),
    }),
  })
}

function createInteractionStyle(geometry: Geometry, mode: 'hover' | 'selected') {
  const color = mode === 'selected' ? '#ffffff' : '#43adf5'
  const fillColor = mode === 'selected' ? 'rgba(255, 255, 255, 0.2)' : 'rgba(67, 173, 245, 0.16)'

  if (geometry instanceof Polygon) {
    return new Style({
      fill: new Fill({ color: fillColor }),
      stroke: new Stroke({ color, width: mode === 'selected' ? 4 : 3 }),
    })
  }

  if (geometry instanceof LineString) {
    return new Style({
      stroke: new Stroke({ color, width: mode === 'selected' ? 8 : 6 }),
    })
  }

  return new Style({
    image: new Circle({
      radius: mode === 'selected' ? 13 : 11,
      fill: new Fill({ color: fillColor }),
      stroke: new Stroke({ color, width: 3 }),
    }),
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

function createFeatureProperties(kind: MapFeatureKind, id: string) {
  // 所有 OpenLayers feature 都挂同一组业务标识，后续点击、hover 和列表联动可统一读取。
  return {
    floodKind: kind,
    floodId: id,
  }
}

function readFeatureRef(feature: Feature<Geometry>): MapFeatureRef | null {
  const kind = feature.get('floodKind') as MapFeatureKind | undefined
  const id = feature.get('floodId') as string | undefined

  if (!kind || !id) {
    return null
  }

  return { kind, id }
}

function isSameFeatureRef(first: MapFeatureRef | null, second: MapFeatureRef | null) {
  return Boolean(first && second && first.kind === second.kind && first.id === second.id)
}

function getBusinessLayers() {
  return [monitoringLayer, riskLayer, rescueLayer, drainageLayer]
}

function getSelectableLayers() {
  return [monitoringLayer, riskLayer, rescueLayer]
}

function findRenderedFeature(refValue: MapFeatureRef | null): Feature<Geometry> | null {
  if (!refValue) {
    return null
  }

  for (const layer of getBusinessLayers()) {
    const feature =
      layer
        ?.getSource()
        ?.getFeatures()
        .find((candidate) =>
          isSameFeatureRef(readFeatureRef(candidate as Feature<Geometry>), refValue),
        ) ?? null

    if (feature) {
      return feature as Feature<Geometry>
    }
  }

  return null
}

function addInteractionClone(feature: Feature<Geometry>, mode: 'hover' | 'selected') {
  const geometry = feature.getGeometry()?.clone()

  if (!geometry) {
    return
  }

  const clone = new Feature({ geometry })
  clone.setStyle(createInteractionStyle(geometry, mode))
  interactionLayer?.getSource()?.addFeature(clone)
}

function syncInteractionOverlay() {
  const source = interactionLayer?.getSource()

  if (!source) {
    return
  }

  source.clear()

  const selectedFeature = findRenderedFeature(mapStore.selectedFeature)
  const hoveredFeature = findRenderedFeature(mapStore.hoveredFeature)

  if (selectedFeature) {
    addInteractionClone(selectedFeature, 'selected')
  }

  if (hoveredFeature && !isSameFeatureRef(mapStore.hoveredFeature, mapStore.selectedFeature)) {
    addInteractionClone(hoveredFeature, 'hover')
  }
}

function syncMonitoringFeatures() {
  // 筛选条件变化时重建站点 feature，保持地图内容与 Pinia 派生列表完全一致。
  const source = monitoringLayer?.getSource()

  if (!source) {
    return
  }

  source.clear()
  source.addFeatures(
    floodStore.filteredMonitoringStations.map((station: MonitoringStation) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat(station.position)),
        ...createFeatureProperties(station.kind, station.id),
      })
      feature.setStyle(
        createStationStyle(station.status, station.name.replace(/(雨量站|水位站)/, '')),
      )
      return feature
    }),
  )
}

function syncRainfallHeatmapFeatures() {
  const source = rainfallHeatmapLayer?.getSource()

  if (!source) {
    return
  }

  source.clear()
  source.addFeatures(
    floodStore.filteredMonitoringStations
      .filter((station) => station.type === 'rainfall')
      .map((station: MonitoringStation) => {
        const feature = new Feature({
          geometry: new Point(fromLonLat(station.position)),
        })
        const warningRatio = station.latestValue / station.warningValue
        const weight = Math.min(Math.max(warningRatio / 1.35, 0.12), 1)

        feature.set('weight', Number(weight.toFixed(2)))
        return feature
      }),
  )
}

function syncRiskFeatures() {
  // 业务数据使用经纬度，渲染前统一转为 Web Mercator，避免不同图层坐标系混用。
  const source = riskLayer?.getSource()

  if (!source) {
    return
  }

  source.clear()
  source.addFeatures(
    floodStore.filteredRiskAreas.map((area: RiskArea) => {
      const feature = new Feature({
        geometry: new Polygon([area.coordinates.map((coordinate) => fromLonLat(coordinate))]),
        ...createFeatureProperties(area.kind, area.id),
      })
      feature.setStyle(createRiskStyle(area.level, area.name))
      return feature
    }),
  )
}

function syncRescueFeatures() {
  const source = rescueLayer?.getSource()

  if (!source) {
    return
  }

  source.clear()
  source.addFeatures(
    floodStore.filteredRescueTeams.map((team: RescueTeam) => {
      const feature = new Feature({
        geometry: new Point(fromLonLat(team.position)),
        ...createFeatureProperties(team.kind, team.id),
      })
      feature.setStyle(createTeamStyle(team.status, team.name))
      return feature
    }),
  )
}

function syncDrainageFeatures() {
  // 排水设施可能是泵站点位，也可能是管网线段；同一设施可生成一个或多个 feature。
  const source = drainageLayer?.getSource()

  if (!source) {
    return
  }

  source.clear()
  source.addFeatures(
    floodStore.filteredDrainageFacilities.flatMap((facility: DrainageFacility) => {
      const features: Feature<Point | LineString>[] = []

      if (facility.position) {
        const pointFeature = new Feature({
          geometry: new Point(fromLonLat(facility.position)),
          ...createFeatureProperties(facility.kind, facility.id),
        })
        pointFeature.setStyle(createDrainagePointStyle(facility.status, facility.name))
        features.push(pointFeature)
      }

      if (facility.path) {
        const lineFeature = new Feature({
          geometry: new LineString(facility.path.map((coordinate) => fromLonLat(coordinate))),
          ...createFeatureProperties(facility.kind, facility.id),
        })
        lineFeature.setStyle(createDrainageLineStyle(facility.status))
        features.push(lineFeature)
      }

      return features
    }),
  )
}

function syncBusinessFeatures() {
  // 统一刷新业务图层，供初始化和筛选 watch 复用。
  syncMonitoringFeatures()
  syncRainfallHeatmapFeatures()
  syncRiskFeatures()
  syncRescueFeatures()
  syncDrainageFeatures()
  syncInteractionOverlay()
}

function syncLayerVisibility() {
  // 底图和业务图层共用一个同步函数，避免 UI 切换和初始化时出现显示状态不一致。
  vectorBaseLayer?.setVisible(mapStore.baseMap === 'vector')
  satelliteBaseLayer?.setVisible(mapStore.baseMap === 'satellite')
  monitoringLayer?.setVisible(mapStore.layerVisibility.monitoringStations)
  riskLayer?.setVisible(mapStore.layerVisibility.riskAreas)
  rescueLayer?.setVisible(mapStore.layerVisibility.rescueTeams)
  drainageLayer?.setVisible(mapStore.layerVisibility.drainageFacilities)
  rainfallHeatmapLayer?.setVisible(mapStore.layerVisibility.rainfallHeatmap)
}

function syncSelectionOverlay(selectedFeatures: Feature<Geometry>[] = []) {
  const source = selectionLayer?.getSource()

  if (!source) {
    return
  }

  source.clear()

  const geometry = mapStore.selectionGeometry

  if (geometry) {
    const areaFeature = new Feature({
      geometry: new Polygon([geometry.coordinates.map((coordinate) => fromLonLat(coordinate))]),
    })
    areaFeature.setStyle(createSelectionAreaStyle())
    source.addFeature(areaFeature)
  }

  source.addFeatures(
    selectedFeatures.map((feature) => {
      const clonedGeometry = feature.getGeometry()?.clone()
      const selectedFeature = new Feature({
        geometry: clonedGeometry,
      })

      if (clonedGeometry) {
        selectedFeature.setStyle(createSelectedFeatureStyle(clonedGeometry))
      }

      return selectedFeature
    }),
  )
}

function readSelectionGeometry(geometry: Geometry, mode: SelectionMode) {
  if (!(geometry instanceof Polygon)) {
    return null
  }

  return {
    type: mode,
    coordinates: normalizeDrawnCoordinates(geometry),
  }
}

function createSelectionResult(feature: Feature<Geometry>): SelectionResult | null {
  const refValue = readFeatureRef(feature)

  if (!refValue || !isSelectableFeatureKind(refValue.kind)) {
    return null
  }

  const entity = floodStore.findEntity(refValue.kind, refValue.id)

  if (!entity) {
    return null
  }

  return {
    kind: refValue.kind,
    id: refValue.id,
    name: entity.name,
    status: getEntityStatus(entity),
  }
}

function collectFeaturesInGeometry(selectionGeometry: Geometry) {
  return getSelectableLayers().flatMap((layer) => {
    if (!layer?.getVisible()) {
      return []
    }

    return (
      layer
        .getSource()
        ?.getFeatures()
        .filter((feature): feature is Feature<Geometry> =>
          isFeatureInsideSelection(feature as Feature<Geometry>, selectionGeometry),
        ) ?? []
    )
  })
}

function finishSpatialSelection(geometry: Geometry) {
  const selectionGeometry = readSelectionGeometry(geometry, mapStore.selectionMode)

  if (!selectionGeometry) {
    stopSpatialSelection()
    return
  }

  const selectedFeatures = collectFeaturesInGeometry(geometry)
  const results = dedupeSelectionResults(
    selectedFeatures
      .map((feature) => createSelectionResult(feature))
      .filter((result): result is SelectionResult => Boolean(result)),
  )

  mapStore.setSelectionResults(selectionGeometry, results)
  syncSelectionOverlay(selectedFeatures)
  stopSpatialSelection(false)
}

function applySpatialSelectionLayerFocus() {
  if (!spatialSelectionLayerSnapshot) {
    spatialSelectionLayerSnapshot = { ...mapStore.layerVisibility }
  }

  mapStore.setLayerVisibility({
    ...mapStore.layerVisibility,
    monitoringStations: true,
    riskAreas: true,
    rescueTeams: true,
    drainageFacilities: false,
    rainfallHeatmap: false,
  })
}

function restoreSpatialSelectionLayerVisibility() {
  if (!spatialSelectionLayerSnapshot) {
    return
  }

  mapStore.setLayerVisibility(spatialSelectionLayerSnapshot)
  spatialSelectionLayerSnapshot = null
}

function stopSpatialSelection(clearDraft = true, restoreLayers = false) {
  mapStore.stopSelecting()

  if (selectionDrawInteraction && map) {
    map.removeInteraction(selectionDrawInteraction)
  }

  selectionDrawInteraction = null
  setDrawNavigationEnabled(true)

  if (restoreLayers) {
    restoreSpatialSelectionLayerVisibility()
  }

  if (clearDraft && mapStore.selectionResults.length === 0) {
    syncSelectionOverlay()
  }
}

function startSpatialSelection(mode = mapStore.selectionMode) {
  if (!map || !selectionLayer) {
    return
  }

  riskAreaDrawEditor.value?.stopEditing(false, true)
  stopSpatialSelection(true, false)
  mapStore.clearSelectionResults()
  applySpatialSelectionLayerFocus()
  mapStore.startSelecting(mode)
  setDrawNavigationEnabled(false)
  selectionLayer.getSource()?.clear()
  selectionDrawInteraction = new Draw({
    source: selectionLayer.getSource() ?? undefined,
    type: mode === 'box' ? 'Circle' : 'Polygon',
    geometryFunction: mode === 'box' ? createBox() : undefined,
  })

  selectionDrawInteraction.on('drawend', (event) => {
    const geometry = event.feature.getGeometry()

    if (!geometry) {
      stopSpatialSelection()
      return
    }

    window.setTimeout(() => finishSpatialSelection(geometry))
  })

  map.addInteraction(selectionDrawInteraction)
}

function toggleSpatialSelection() {
  if (mapStore.isSelecting) {
    stopSpatialSelection(true, true)
    return
  }

  startSpatialSelection()
}

function setSpatialSelectionMode(mode: SelectionMode) {
  mapStore.setSelectionMode(mode)

  if (mapStore.isSelecting) {
    startSpatialSelection(mode)
  }
}

function clearSpatialSelection() {
  stopSpatialSelection(true, true)
  mapStore.clearSelectionResults()
  syncSelectionOverlay()
}

function selectSpatialResult(result: SelectionResult) {
  floodStore.selectEntity(result.kind, result.id)
  mapStore.setSelectedFeature({ kind: result.kind, id: result.id })
}

function setDrawNavigationEnabled(enabled: boolean) {
  map?.getInteractions().forEach((interaction) => {
    if (interaction instanceof DragPan || interaction instanceof DoubleClickZoom) {
      interaction.setActive(enabled)
    }
  })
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
    coordinates.push([...first])
  }

  return coordinates
}

function selectRiskArea(area: RiskArea) {
  const featureRef = { kind: area.kind, id: area.id }

  floodStore.selectEntity(featureRef.kind, featureRef.id)
  mapStore.setSelectedFeature(featureRef)
}

function prepareRiskAreaDrawEditing() {
  stopSpatialSelection(true, true)
  mapStore.clearSelectionResults()
  syncSelectionOverlay()
  floodStore.clearSelectedEntity()
  mapStore.setSelectedFeature(null)
  mapStore.setHoveredFeature(null)
  syncInteractionOverlay()
}

function handleRiskAreaDrawActiveChange(active: boolean) {
  isRiskAreaEditing.value = active
}

function handleRiskAreaDrawSubmit(areas: RiskArea[]) {
  areas.forEach((area) => floodStore.addRiskArea(area))

  const firstArea = areas[0]

  if (firstArea) {
    selectRiskArea(firstArea)
    window.setTimeout(() => {
      syncBusinessFeatures()
      focusSelectedFeature()
    })
  }
}

function deleteSelectedUserRiskArea() {
  const area = selectedUserRiskArea.value

  if (!area) {
    return
  }

  const featureRef = { kind: area.kind, id: area.id }

  if (!floodStore.removeUserRiskArea(area.id)) {
    return
  }

  mapStore.removeSelectionResult(featureRef)
  mapStore.setSelectedFeature(null)
  mapStore.setHoveredFeature(null)
  syncBusinessFeatures()
  syncSelectionOverlay()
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
  const selectedTeam =
    floodStore.selectedEntity?.kind === 'rescue-team'
      ? (floodStore.selectedEntityDetail as RescueTeam | null)
      : null

  if (selectedTeam?.targetRiskAreaId) {
    return selectedTeam
  }

  return floodStore.filteredRescueTeams.find((team) => team.targetRiskAreaId) ?? null
}

function createTrajectoryCoordinates(team: RescueTeam, target: RiskArea): Coordinate[] {
  const targetCenter = getRiskAreaCenter(target)
  const [startLongitude, startLatitude] = team.position
  const [endLongitude, endLatitude] = targetCenter
  const deltaLongitude = endLongitude - startLongitude
  const deltaLatitude = endLatitude - startLatitude

  return Array.from({ length: 12 }, (_, index) => {
    const rate = index / 11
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

function prepareTrajectory() {
  const team = findTrajectoryTeam()
  const target = team?.targetRiskAreaId
    ? (floodStore.findEntity('risk-area', team.targetRiskAreaId) as RiskArea | null)
    : null

  if (!team || !target) {
    return false
  }

  activeTrajectoryTeamId.value = team.id
  activeTrajectoryTargetId.value = target.id
  syncTrajectoryLayer()
  return true
}

function clearTrajectory() {
  pauseTrajectory()
  trajectoryLayer?.getSource()?.clear()
  trajectoryProgress.value = 0
  activeTrajectoryTeamId.value = null
  activeTrajectoryTargetId.value = null
}

function stepTrajectory(timestamp: number) {
  if (!isTrajectoryPlaying.value) {
    return
  }

  if (!lastTrajectoryFrameTime) {
    lastTrajectoryFrameTime = timestamp
  }

  const elapsed = timestamp - lastTrajectoryFrameTime
  lastTrajectoryFrameTime = timestamp
  trajectoryProgress.value = Math.min(trajectoryProgress.value + elapsed / trajectoryDuration, 1)
  syncTrajectoryLayer()

  if (trajectoryProgress.value >= 1) {
    clearTrajectory()
    return
  }

  trajectoryFrameId = window.requestAnimationFrame(stepTrajectory)
}

function playTrajectory() {
  if (!prepareTrajectory()) {
    return
  }

  if (trajectoryProgress.value >= 1) {
    trajectoryProgress.value = 0
  }

  isTrajectoryPlaying.value = true
  lastTrajectoryFrameTime = 0
  trajectoryFrameId = window.requestAnimationFrame(stepTrajectory)
}

function pauseTrajectory() {
  isTrajectoryPlaying.value = false
  lastTrajectoryFrameTime = 0

  if (trajectoryFrameId !== null) {
    window.cancelAnimationFrame(trajectoryFrameId)
    trajectoryFrameId = null
  }
}

function resetTrajectory() {
  pauseTrajectory()
  trajectoryProgress.value = 0
  void prepareTrajectory()
}

function focusFeature(feature: Feature<Geometry>, zoom = Math.max(mapStore.zoom, 13)) {
  const geometry = feature.getGeometry()

  if (!geometry || !map) {
    return
  }

  const center = getExtentCenter(geometry.getExtent())
  map.getView().animate({
    center,
    zoom,
    duration: 350,
  })
}

function focusSelectedFeature() {
  const feature = findRenderedFeature(mapStore.selectedFeature)

  if (feature) {
    focusFeature(feature)
  }
}

function locateToWuhan() {
  // 视图回到默认城市中心，同时写回 store，保证状态栏和地图动画一致。
  const nextZoom = 11
  mapStore.setView([...WUHAN_CENTER], nextZoom)
  map?.getView().animate({
    center: fromLonLat(WUHAN_CENTER),
    zoom: nextZoom,
    duration: 350,
  })
}

function bindViewSync(nextMap: Map) {
  // 用户平移/缩放地图后，将 OpenLayers View 变化同步回全局状态，供状态栏和后续联动使用。
  const view = nextMap.getView()

  view.on('change:center', () => {
    const center = view.getCenter()

    if (!center) {
      return
    }

    const coordinate = toLonLat(center)
    const longitude = coordinate[0] ?? mapStore.center[0]
    const latitude = coordinate[1] ?? mapStore.center[1]

    mapStore.setView([Number(longitude.toFixed(6)), Number(latitude.toFixed(6))])
  })

  view.on('change:resolution', () => {
    mapStore.setZoom(Number((view.getZoom() ?? 0).toFixed(2)))
  })
}

function bindFeatureInteractions(nextMap: Map) {
  nextMap.on('pointermove', (event) => {
    if (event.dragging || mapStore.isSelecting || isRiskAreaEditing.value) {
      return
    }

    const feature = nextMap.forEachFeatureAtPixel(event.pixel, (candidate) => {
      const typedFeature = candidate as Feature<Geometry>
      return readFeatureRef(typedFeature) ? typedFeature : null
    })
    const nextHoveredFeature = feature ? readFeatureRef(feature) : null

    nextMap.getTargetElement().style.cursor = nextHoveredFeature ? 'pointer' : ''
    mapStore.setHoveredFeature(nextHoveredFeature)
    syncInteractionOverlay()
  })

  nextMap.on('click', (event) => {
    if (isRiskAreaEditing.value) {
      riskAreaDrawEditor.value?.handleMapClick(event)
      return
    }

    if (mapStore.isSelecting) {
      return
    }

    const feature = nextMap.forEachFeatureAtPixel(event.pixel, (candidate) => {
      const typedFeature = candidate as Feature<Geometry>
      return readFeatureRef(typedFeature) ? typedFeature : null
    })

    if (!feature) {
      return
    }

    const featureRef = readFeatureRef(feature)

    if (!featureRef) {
      return
    }

    mapStore.setSelectedFeature(featureRef)
    floodStore.selectEntity(featureRef.kind, featureRef.id)
    syncInteractionOverlay()
    focusFeature(feature)
  })
}

function initMap() {
  // jsdom 单测环境缺少 ResizeObserver，真实浏览器中再初始化 OpenLayers。
  if (!mapTarget.value || map || typeof ResizeObserver === 'undefined') {
    return
  }

  // 高德 Web 瓦片采用 Web Mercator，可直接作为 OpenLayers 默认投影底图使用。
  vectorBaseLayer = new TileLayer({
    source: new XYZ({
      url: 'https://webrd0{1-4}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=7&x={x}&y={y}&z={z}',
      attributions: '© 高德地图',
    }),
    visible: mapStore.baseMap === 'vector',
  })

  satelliteBaseLayer = new TileLayer({
    source: new XYZ({
      url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      attributions: 'Tiles © Esri',
    }),
    visible: mapStore.baseMap === 'satellite',
  })

  riskLayer = new VectorLayer({
    source: new VectorSource(),
    declutter: 'business-labels',
    zIndex: 20,
  })
  drainageLayer = new VectorLayer({
    source: new VectorSource(),
    declutter: 'business-labels',
    zIndex: 30,
  })
  monitoringLayer = new VectorLayer({
    source: new VectorSource(),
    declutter: 'business-labels',
    zIndex: 40,
  })
  rainfallHeatmapLayer = new HeatmapLayer({
    source: new VectorSource(),
    blur: 22,
    radius: 18,
    weight: 'weight',
    gradient: ['#2aa7ff', '#35c46f', '#f5d33f', '#ff8a32', '#f05b5b'],
    visible: mapStore.layerVisibility.rainfallHeatmap,
    zIndex: 45,
  })
  rescueLayer = new VectorLayer({
    source: new VectorSource(),
    declutter: 'business-labels',
    zIndex: 50,
  })
  trajectoryLayer = new VectorLayer({
    source: new VectorSource(),
    zIndex: 80,
  })
  riskDraftLayer = new VectorLayer({
    source: new VectorSource(),
    zIndex: 85,
  })
  riskDraftLayerRef.value = riskDraftLayer
  selectionLayer = new VectorLayer({
    source: new VectorSource(),
    zIndex: 90,
  })
  interactionLayer = new VectorLayer({
    source: new VectorSource(),
    zIndex: 100,
  })

  map = new Map({
    target: mapTarget.value,
    layers: [
      vectorBaseLayer,
      satelliteBaseLayer,
      riskLayer,
      drainageLayer,
      monitoringLayer,
      rainfallHeatmapLayer,
      rescueLayer,
      trajectoryLayer,
      riskDraftLayer,
      selectionLayer,
      interactionLayer,
    ],
    view: new View({
      center: fromLonLat(mapStore.center),
      zoom: mapStore.zoom,
      minZoom: 8,
      maxZoom: 18,
    }),
    controls: [],
  })
  mapRef.value = map

  bindViewSync(map)
  bindFeatureInteractions(map)
  syncLayerVisibility()
  syncBusinessFeatures()
}

onMounted(() => {
  initMap()
})

onBeforeUnmount(() => {
  pauseTrajectory()
  stopSpatialSelection(true, true)
  riskAreaDrawEditor.value?.stopEditing(false, true)
  map?.setTarget(undefined)
  map = null
  mapRef.value = null
  riskDraftLayerRef.value = null
})

watch(
  () => mapStore.baseMap,
  () => syncLayerVisibility(),
)

watch(
  () => ({ ...mapStore.layerVisibility }),
  () => syncLayerVisibility(),
  { deep: true },
)

watch(
  () => [
    floodStore.filteredMonitoringStations,
    floodStore.filteredRiskAreas,
    floodStore.filteredRescueTeams,
    floodStore.filteredDrainageFacilities,
  ],
  () => syncBusinessFeatures(),
  { deep: true },
)

watch(
  () => mapStore.selectedFeature,
  () => {
    syncInteractionOverlay()
    focusSelectedFeature()
  },
  { deep: true },
)

watch(
  () => floodStore.filteredRescueTeams,
  () => {
    if (!activeTrajectoryTeamId.value) {
      return
    }

    void prepareTrajectory()
  },
  { deep: true },
)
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
      <n-tooltip trigger="hover">
        <template #trigger>
          <n-button quaternary circle size="small" @click="locateToWuhan">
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
            :type="mapStore.isSelecting ? 'primary' : 'default'"
            @click="toggleSpatialSelection"
          >
            <template #icon>
              <n-icon>
                <ScanOutline />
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
        @update:value="(value) => setSpatialSelectionMode(value as SelectionMode)"
      >
        <n-radio-button value="box">矩形</n-radio-button>
        <n-radio-button value="polygon">多边形</n-radio-button>
      </n-radio-group>
      <RiskAreaDrawEditor
        ref="riskAreaDrawEditor"
        :map="mapRef"
        :draft-layer="riskDraftLayerRef"
        @before-start="prepareRiskAreaDrawEditing"
        @active-change="handleRiskAreaDrawActiveChange"
        @submitted="handleRiskAreaDrawSubmit"
      />
      <n-tooltip trigger="hover">
        <template #trigger>
          <n-button
            quaternary
            circle
            size="small"
            @click="isTrajectoryPlaying ? pauseTrajectory() : playTrajectory()"
          >
            <template #icon>
              <n-icon>
                <PauseOutline v-if="isTrajectoryPlaying" />
                <PlayOutline v-else />
              </n-icon>
            </template>
          </n-button>
        </template>
        {{ isTrajectoryPlaying ? '暂停轨迹回放' : '播放救援轨迹' }}
      </n-tooltip>
      <n-tooltip trigger="hover">
        <template #trigger>
          <n-button quaternary circle size="small" @click="resetTrajectory">
            <template #icon>
              <n-icon>
                <RefreshOutline />
              </n-icon>
            </template>
          </n-button>
        </template>
        重置轨迹
      </n-tooltip>
      <n-tooltip v-if="selectedUserRiskArea && !isRiskAreaEditing" trigger="hover">
        <template #trigger>
          <n-button quaternary circle size="small" type="error" @click="deleteSelectedUserRiskArea">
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

    <div ref="mapTarget" class="map-stage__map" />
    <div id="risk-draw-editor-target" />

    <div v-if="mapStore.isSelecting" class="map-stage__draw-hint">
      <strong>空间选择</strong>
      <span>
        {{ mapStore.selectionMode === 'box' ? '拖拽绘制查询矩形' : '单击添加点，双击完成圈选' }}
      </span>
    </div>

    <MapLegend v-if="showMapReferencePanels" />

    <MapLayerCounts
      v-if="showMapReferencePanels"
      :monitoring-stations="layerCounts.monitoringStations"
      :risk-areas="layerCounts.riskAreas"
      :rescue-teams="layerCounts.rescueTeams"
      :drainage-facilities="layerCounts.drainageFacilities"
    />

    <SpatialSelectionOverlay @clear="clearSpatialSelection" @select="selectSpatialResult" />

    <div v-if="activeTrajectoryTeam" class="map-stage__trajectory">
      <div>
        <strong>轨迹回放</strong>
        <span>{{ trajectoryStatusText }}</span>
      </div>
      <div class="map-stage__trajectory-progress">
        <i :style="{ width: `${Math.round(trajectoryProgress * 100)}%` }" />
      </div>
    </div>

    <span class="map-stage__coord">中心 {{ mapStore.center[0] }}, {{ mapStore.center[1] }}</span>
    <span class="map-stage__zoom">Zoom {{ mapStore.zoom }}</span>
  </section>
</template>

<style scoped>
.map-stage {
  position: relative;
  overflow: hidden;
  min-height: 420px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: #0d141b;
}

.map-stage__toolbar {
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

.map-stage__map {
  position: absolute;
  inset: 0;
}

.map-stage__map :deep(.ol-viewport) {
  background: #0d141b;
}

.map-stage__draw-hint {
  position: absolute;
  z-index: 1;
  top: 72px;
  left: 14px;
  max-width: min(300px, calc(100% - 28px));
  padding: 10px 12px;
  border: 1px solid #1f9cf0;
  border-radius: 8px;
  background: rgb(16 32 45 / 90%);
  backdrop-filter: blur(8px);
}

.map-stage__draw-hint strong,
.map-stage__draw-hint span {
  display: block;
}

.map-stage__draw-hint strong {
  color: #f5f8fb;
  font-size: 13px;
}

.map-stage__draw-hint span {
  margin-top: 3px;
  color: #9cd7ff;
  font-size: 12px;
}

.map-stage__trajectory {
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

.map-stage__trajectory strong,
.map-stage__trajectory span {
  display: block;
}

.map-stage__trajectory strong {
  color: #f5f8fb;
  font-size: 13px;
}

.map-stage__trajectory span {
  overflow: hidden;
  margin-top: 3px;
  color: #9fb1c3;
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.map-stage__trajectory-progress {
  overflow: hidden;
  height: 5px;
  margin-top: 9px;
  border-radius: 999px;
  background: #243240;
}

.map-stage__trajectory-progress i {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: #43adf5;
  transition: width 80ms linear;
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
