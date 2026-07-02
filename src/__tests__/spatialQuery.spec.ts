import { describe, expect, it } from 'vitest'
import Feature from 'ol/Feature'
import Point from 'ol/geom/Point'
import Polygon from 'ol/geom/Polygon'

import {
  dedupeSelectionResults,
  isFeatureInsideSelection,
  isSelectableFeatureKind,
  summarizeSelectionResults,
} from '@/utils/spatialQuery'

describe('spatialQuery', () => {
  const selection = new Polygon([
    [
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [0, 0],
    ],
  ])

  it('checks point and polygon features against a selection geometry', () => {
    const innerPoint = new Feature({ geometry: new Point([5, 5]) })
    const outerPoint = new Feature({ geometry: new Point([20, 20]) })
    const innerPolygon = new Feature({
      geometry: new Polygon([
        [
          [2, 2],
          [4, 2],
          [4, 4],
          [2, 2],
        ],
      ]),
    })

    expect(isFeatureInsideSelection(innerPoint, selection)).toBe(true)
    expect(isFeatureInsideSelection(outerPoint, selection)).toBe(false)
    expect(isFeatureInsideSelection(innerPolygon, selection)).toBe(true)
  })

  it('limits selectable kinds to topic required resources', () => {
    expect(isSelectableFeatureKind('monitoring-station')).toBe(true)
    expect(isSelectableFeatureKind('risk-area')).toBe(true)
    expect(isSelectableFeatureKind('rescue-team')).toBe(true)
    expect(isSelectableFeatureKind('drainage-facility')).toBe(false)
  })

  it('dedupes and summarizes selection results', () => {
    const results = dedupeSelectionResults([
      { kind: 'risk-area', id: 'risk-001', name: '积水点', status: '危急' },
      { kind: 'risk-area', id: 'risk-001', name: '积水点', status: '危急' },
      { kind: 'rescue-team', id: 'team-001', name: '救援队', status: '出发' },
    ])

    expect(results).toHaveLength(2)
    expect(summarizeSelectionResults(results)).toEqual({
      total: 2,
      monitoringStations: 0,
      riskAreas: 1,
      rescueTeams: 1,
    })
  })
})
