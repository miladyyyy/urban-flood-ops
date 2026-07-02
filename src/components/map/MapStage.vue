<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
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
import Draw from 'ol/interaction/Draw'
import { fromLonLat, toLonLat } from 'ol/proj'
import VectorSource from 'ol/source/Vector'
import XYZ from 'ol/source/XYZ'
import { Circle, Fill, Icon, Stroke, Style, Text } from 'ol/style'
import { NButton, NIcon, NRadioButton, NRadioGroup } from 'naive-ui'
import {
  CreateOutline,
  LocateOutline,
  PauseOutline,
  PlayOutline,
  RefreshOutline,
  ScanOutline,
} from '@vicons/ionicons5'

import { WUHAN_CENTER } from '@/data/mockFloodData'
import { useFloodStore } from '@/stores/flood'
import { useMapStore, type BaseMapType, type MapFeatureRef } from '@/stores/map'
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
let selectionLayer: VectorLayer<VectorSource> | null = null
let interactionLayer: VectorLayer<VectorSource> | null = null
let trajectoryLayer: VectorLayer<VectorSource> | null = null
let drawInteraction: Draw | null = null
let trajectoryFrameId: number | null = null
let lastTrajectoryFrameTime = 0

const trajectoryProgress = ref(0)
const isTrajectoryPlaying = ref(false)
const isDrawingRiskArea = ref(false)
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

const selectionSummary = computed(() => {
  const results = mapStore.selectionResults

  return {
    total: results.length,
    monitoringStations: results.filter((feature) => feature.kind === 'monitoring-station').length,
    riskAreas: results.filter((feature) => feature.kind === 'risk-area').length,
    rescueTeams: results.filter((feature) => feature.kind === 'rescue-team').length,
    drainageFacilities: results.filter((feature) => feature.kind === 'drainage-facility').length,
  }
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
    image: new Circle({
      radius: 9,
      fill: new Fill({ color: '#f5d33f' }),
      stroke: new Stroke({ color: '#ffffff', width: 3 }),
    }),
    text: createText('救援车', -18),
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

function collectFeaturesInCurrentExtent() {
  if (!map) {
    return []
  }

  const size = map.getSize()

  if (!size) {
    return []
  }

  const extent = map.getView().calculateExtent(size)
  const layers = getBusinessLayers()

  return layers.flatMap((layer) => {
    if (!layer?.getVisible()) {
      return []
    }

    return (
      layer
        .getSource()
        ?.getFeatures()
        .filter((feature): feature is Feature<Geometry> => {
          const geometry = feature.getGeometry()
          return Boolean(geometry?.intersectsExtent(extent))
        }) ?? []
    )
  })
}

function runViewportQuery() {
  if (!map) {
    return
  }

  const size = map.getSize()

  if (!size) {
    return
  }

  const selectedFeatures = collectFeaturesInCurrentExtent()
  const mapExtent = map.getView().calculateExtent(size)
  const minX = mapExtent[0] ?? 0
  const minY = mapExtent[1] ?? 0
  const maxX = mapExtent[2] ?? minX
  const maxY = mapExtent[3] ?? minY
  const toQueryCoordinate = (coordinate: number[]): Coordinate => {
    const lonLat = toLonLat(coordinate)
    const longitude = lonLat[0] ?? 0
    const latitude = lonLat[1] ?? 0

    return [Number(longitude.toFixed(6)), Number(latitude.toFixed(6))]
  }
  const queryGeometry = {
    type: 'box' as const,
    coordinates: [
      toQueryCoordinate([minX, minY]),
      toQueryCoordinate([maxX, minY]),
      toQueryCoordinate([maxX, maxY]),
      toQueryCoordinate([minX, maxY]),
      toQueryCoordinate([minX, minY]),
    ],
  }

  const uniqueResults: MapFeatureRef[] = Array.from(
    new globalThis.Map(
      selectedFeatures.map((feature) => {
        const kind = feature.get('floodKind') as MapFeatureKind
        const id = feature.get('floodId') as string
        return [`${kind}-${id}`, { kind, id }]
      }),
    ).values(),
  )

  mapStore.setSelectionResults(queryGeometry, uniqueResults)
  syncSelectionOverlay(selectedFeatures)
}

function clearViewportQuery() {
  mapStore.clearSelectionResults()
  syncSelectionOverlay()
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

function createUserRiskArea(coordinates: Coordinate[]): RiskArea {
  const nextIndex =
    floodStore.riskAreas.filter((area) => area.createdByUser || area.id.startsWith('user-risk-'))
      .length + 1
  const affectedArea = Math.max(0.2, Number((coordinates.length * 0.12).toFixed(1)))

  return {
    id: `user-risk-${Date.now()}`,
    kind: 'risk-area',
    name: `人工上报积水区-${nextIndex}`,
    district: '现场上报',
    level: 'moderate',
    coordinates,
    affectedArea,
    affectedPopulation: Math.round(affectedArea * 850),
    reportedAt: formatReportTime(),
    source: 'field-report',
    disposalStatus: 'reported',
    createdByUser: true,
  }
}

function selectRiskArea(area: RiskArea) {
  const featureRef = { kind: area.kind, id: area.id }

  floodStore.selectEntity(featureRef.kind, featureRef.id)
  mapStore.setSelectedFeature(featureRef)
}

function stopDrawingRiskArea() {
  isDrawingRiskArea.value = false

  if (drawInteraction && map) {
    map.removeInteraction(drawInteraction)
  }

  drawInteraction = null
}

function startDrawingRiskArea() {
  if (!map || !riskLayer) {
    return
  }

  stopDrawingRiskArea()
  isDrawingRiskArea.value = true
  drawInteraction = new Draw({
    source: riskLayer.getSource() ?? undefined,
    type: 'Polygon',
  })

  drawInteraction.on('drawend', (event) => {
    const geometry = event.feature.getGeometry()

    if (!(geometry instanceof Polygon)) {
      stopDrawingRiskArea()
      return
    }

    const coordinates = normalizeDrawnCoordinates(geometry)

    if (coordinates.length < 4) {
      stopDrawingRiskArea()
      return
    }

    const area = createUserRiskArea(coordinates)
    floodStore.addRiskArea(area)
    selectRiskArea(area)
    window.setTimeout(() => {
      syncBusinessFeatures()
      focusSelectedFeature()
    })
    stopDrawingRiskArea()
  })

  map.addInteraction(drawInteraction)
}

function toggleDrawingRiskArea() {
  if (isDrawingRiskArea.value) {
    stopDrawingRiskArea()
    return
  }

  startDrawingRiskArea()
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
    isTrajectoryPlaying.value = false
    lastTrajectoryFrameTime = 0
    trajectoryFrameId = null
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
    if (event.dragging) {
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
    if (isDrawingRiskArea.value) {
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
  stopDrawingRiskArea()
  map?.setTarget(undefined)
  map = null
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
      <n-button quaternary circle size="small" title="定位至武汉中心" @click="locateToWuhan">
        <template #icon>
          <n-icon>
            <LocateOutline />
          </n-icon>
        </template>
      </n-button>
      <n-button quaternary circle size="small" title="空间查询" @click="runViewportQuery">
        <template #icon>
          <n-icon>
            <ScanOutline />
          </n-icon>
        </template>
      </n-button>
      <n-button
        quaternary
        circle
        size="small"
        :type="isDrawingRiskArea ? 'primary' : 'default'"
        :title="isDrawingRiskArea ? '退出绘制积水区' : '绘制积水区'"
        @click="toggleDrawingRiskArea"
      >
        <template #icon>
          <n-icon>
            <CreateOutline />
          </n-icon>
        </template>
      </n-button>
      <n-button
        quaternary
        circle
        size="small"
        :title="isTrajectoryPlaying ? '暂停轨迹回放' : '播放救援轨迹'"
        @click="isTrajectoryPlaying ? pauseTrajectory() : playTrajectory()"
      >
        <template #icon>
          <n-icon>
            <PauseOutline v-if="isTrajectoryPlaying" />
            <PlayOutline v-else />
          </n-icon>
        </template>
      </n-button>
      <n-button quaternary circle size="small" title="重置轨迹" @click="resetTrajectory">
        <template #icon>
          <n-icon>
            <RefreshOutline />
          </n-icon>
        </template>
      </n-button>
    </div>

    <div ref="mapTarget" class="map-stage__map" />

    <div v-if="isDrawingRiskArea" class="map-stage__draw-hint">
      <strong>绘制积水区</strong>
      <span>单击添加边界点，双击完成上报</span>
    </div>

    <div class="map-stage__legend">
      <span><i class="legend-dot legend-dot--normal" />正常</span>
      <span><i class="legend-dot legend-dot--warning" />预警</span>
      <span><i class="legend-dot legend-dot--critical" />危急</span>
      <span><i class="legend-line" />排水管网</span>
    </div>

    <div class="map-stage__counts">
      <div>
        <strong>{{ layerCounts.monitoringStations }}</strong>
        <span>站点</span>
      </div>
      <div>
        <strong>{{ layerCounts.riskAreas }}</strong>
        <span>险情</span>
      </div>
      <div>
        <strong>{{ layerCounts.rescueTeams }}</strong>
        <span>队伍</span>
      </div>
      <div>
        <strong>{{ layerCounts.drainageFacilities }}</strong>
        <span>设施</span>
      </div>
    </div>

    <div v-if="selectionSummary.total > 0" class="map-stage__query">
      <div>
        <strong>空间查询</strong>
        <span>
          {{ selectionSummary.total }} 项 · 站点 {{ selectionSummary.monitoringStations }} / 险情
          {{ selectionSummary.riskAreas }} / 队伍 {{ selectionSummary.rescueTeams }}
        </span>
      </div>
      <button type="button" @click="clearViewportQuery">清除</button>
    </div>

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

.map-stage__legend,
.map-stage__counts {
  position: absolute;
  z-index: 1;
  right: 14px;
  display: grid;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(16 20 24 / 86%);
  backdrop-filter: blur(8px);
}

.map-stage__legend {
  top: 14px;
  gap: 8px;
  padding: 10px 12px;
}

.map-stage__legend span {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #d3deea;
  font-size: 12px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border: 2px solid #ffffff;
  border-radius: 50%;
}

.legend-dot--normal {
  background: #35c46f;
}

.legend-dot--warning {
  background: #f5b53f;
}

.legend-dot--critical {
  background: #f05b5b;
}

.legend-line {
  width: 18px;
  height: 0;
  border-top: 3px solid #35c46f;
}

.map-stage__counts {
  bottom: 52px;
  grid-template-columns: repeat(4, 58px);
  padding: 10px;
}

.map-stage__counts div {
  text-align: center;
}

.map-stage__counts strong,
.map-stage__counts span {
  display: block;
}

.map-stage__counts strong {
  color: #f5f8fb;
  font-size: 18px;
  line-height: 1;
}

.map-stage__counts span {
  margin-top: 4px;
  color: #91a4b7;
  font-size: 12px;
}

.map-stage__query {
  position: absolute;
  z-index: 1;
  right: 14px;
  bottom: 108px;
  display: flex;
  max-width: min(380px, calc(100% - 28px));
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 10px 12px;
  border: 1px solid #31536d;
  border-radius: 8px;
  background: rgb(16 20 24 / 88%);
  backdrop-filter: blur(8px);
}

.map-stage__query strong,
.map-stage__query span {
  display: block;
}

.map-stage__query strong {
  color: #f5f8fb;
  font-size: 13px;
}

.map-stage__query span {
  margin-top: 3px;
  color: #9fb1c3;
  font-size: 12px;
}

.map-stage__query button {
  flex: 0 0 auto;
  height: 26px;
  padding: 0 9px;
  border: 1px solid #31536d;
  border-radius: 6px;
  color: #9cd7ff;
  background: #132534;
  cursor: pointer;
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
