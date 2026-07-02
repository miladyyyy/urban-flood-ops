import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { WUHAN_CENTER } from '@/data/mockFloodData'
import type { Coordinate, FloodResourceKind } from '@/types/flood'

export type BaseMapType = 'vector' | 'satellite'

export type BusinessLayerKey =
  | 'monitoringStations'
  | 'riskAreas'
  | 'rescueTeams'
  | 'drainageFacilities'
  | 'rainfallHeatmap'

export interface MapFeatureRef {
  kind: FloodResourceKind
  id: string
}

export interface LayerVisibility {
  monitoringStations: boolean
  riskAreas: boolean
  rescueTeams: boolean
  drainageFacilities: boolean
  rainfallHeatmap: boolean
}

export interface SelectionGeometry {
  type: 'box' | 'polygon'
  coordinates: Coordinate[]
}

const defaultLayerVisibility = (): LayerVisibility => ({
  monitoringStations: true,
  riskAreas: true,
  rescueTeams: true,
  drainageFacilities: true,
  rainfallHeatmap: false,
})

export const useMapStore = defineStore('map', () => {
  const center = ref<Coordinate>([...WUHAN_CENTER])
  const zoom = ref(11)
  const baseMap = ref<BaseMapType>('vector')
  const layerVisibility = ref<LayerVisibility>(defaultLayerVisibility())
  const hoveredFeature = ref<MapFeatureRef | null>(null)
  const selectedFeature = ref<MapFeatureRef | null>(null)
  const selectionGeometry = ref<SelectionGeometry | null>(null)
  const selectionResults = ref<MapFeatureRef[]>([])

  const visibleBusinessLayers = computed(() =>
    Object.entries(layerVisibility.value)
      .filter(([, visible]) => visible)
      .map(([layer]) => layer as BusinessLayerKey),
  )

  function setView(nextCenter: Coordinate, nextZoom = zoom.value) {
    center.value = [...nextCenter]
    zoom.value = nextZoom
  }

  function setZoom(nextZoom: number) {
    zoom.value = nextZoom
  }

  function setBaseMap(nextBaseMap: BaseMapType) {
    baseMap.value = nextBaseMap
  }

  function setLayerVisible(layer: BusinessLayerKey, visible: boolean) {
    layerVisibility.value = {
      ...layerVisibility.value,
      [layer]: visible,
    }
  }

  function toggleLayer(layer: BusinessLayerKey) {
    setLayerVisible(layer, !layerVisibility.value[layer])
  }

  function resetLayerVisibility() {
    layerVisibility.value = defaultLayerVisibility()
  }

  function setHoveredFeature(feature: MapFeatureRef | null) {
    hoveredFeature.value = feature
  }

  function setSelectedFeature(feature: MapFeatureRef | null) {
    selectedFeature.value = feature
  }

  function setSelectionResults(geometry: SelectionGeometry, results: MapFeatureRef[]) {
    selectionGeometry.value = geometry
    selectionResults.value = results
  }

  function clearSelectionResults() {
    selectionGeometry.value = null
    selectionResults.value = []
  }

  return {
    center,
    zoom,
    baseMap,
    layerVisibility,
    hoveredFeature,
    selectedFeature,
    selectionGeometry,
    selectionResults,
    visibleBusinessLayers,
    setView,
    setZoom,
    setBaseMap,
    setLayerVisible,
    toggleLayer,
    resetLayerVisibility,
    setHoveredFeature,
    setSelectedFeature,
    setSelectionResults,
    clearSelectionResults,
  }
})
