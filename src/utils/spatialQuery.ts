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
    // 点位没有面积，直接用点的 extent 与选择面相交判断即可。
    return selectionGeometry.intersectsExtent(geometry.getExtent())
  }

  // OpenLayers 对复杂面/线做精确包含成本较高，这里先用 extent 快速排除明显不相交对象。
  const extentMatched =
    selectionGeometry.intersectsExtent(geometry.getExtent()) ||
    geometry.intersectsExtent(selectionGeometry.getExtent())

  if (!extentMatched) {
    return false
  }

  const center = getCenter(geometry.getExtent())
  const centerX = center[0] ?? 0
  const centerY = center[1] ?? 0

  // 面和线使用几何中心做二次判断，避免只有外接矩形相交就被误选。
  return selectionGeometry.intersectsExtent([centerX, centerY, centerX, centerY])
}

export function dedupeSelectionResults(results: SelectionResult[]) {
  // 空间查询可能命中同一业务对象的多个 feature，用 kind + id 合并成列表项。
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
