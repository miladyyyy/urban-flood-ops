import Feature from 'ol/Feature'
import { getCenter } from 'ol/extent'
import Geometry from 'ol/geom/Geometry'
import Point from 'ol/geom/Point'

import type { FloodResourceKind } from '@/types/flood'
import type { MapFeatureRef, SelectionResult } from '@/stores/map'

const selectableKinds = new Set<FloodResourceKind>([
  'monitoring-station',
  'risk-area',
  'rescue-team',
])

export function isSelectableFeatureKind(kind: FloodResourceKind) {
  return selectableKinds.has(kind)
}

export function isFeatureInsideSelection(feature: Feature<Geometry>, selectionGeometry: Geometry) {
  const geometry = feature.getGeometry()

  if (!geometry) {
    return false
  }

  if (geometry instanceof Point) {
    return selectionGeometry.intersectsExtent(geometry.getExtent())
  }

  const extentMatched =
    selectionGeometry.intersectsExtent(geometry.getExtent()) ||
    geometry.intersectsExtent(selectionGeometry.getExtent())

  if (!extentMatched) {
    return false
  }

  const center = getCenter(geometry.getExtent())
  const centerX = center[0] ?? 0
  const centerY = center[1] ?? 0

  return selectionGeometry.intersectsExtent([centerX, centerY, centerX, centerY])
}

export function dedupeSelectionResults(results: SelectionResult[]) {
  return Array.from(
    new Map(results.map((result) => [`${result.kind}-${result.id}`, result])).values(),
  )
}

export function summarizeSelectionResults(results: MapFeatureRef[]) {
  return {
    total: results.length,
    monitoringStations: results.filter((feature) => feature.kind === 'monitoring-station').length,
    riskAreas: results.filter((feature) => feature.kind === 'risk-area').length,
    rescueTeams: results.filter((feature) => feature.kind === 'rescue-team').length,
  }
}
