import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { WUHAN_CENTER } from '@/data/mockFloodData'
import { useMapStore } from '@/stores/map'

describe('useMapStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('stores map view and base map preferences', () => {
    const store = useMapStore()

    expect(store.center).toEqual(WUHAN_CENTER)
    expect(store.baseMap).toBe('vector')

    store.setView([114.36, 30.58], 13)
    store.setBaseMap('satellite')

    expect(store.center).toEqual([114.36, 30.58])
    expect(store.zoom).toBe(13)
    expect(store.baseMap).toBe('satellite')
  })

  it('toggles business layer visibility', () => {
    const store = useMapStore()

    store.toggleLayer('riskAreas')

    expect(store.layerVisibility.riskAreas).toBe(false)
    expect(store.visibleBusinessLayers).not.toContain('riskAreas')

    store.resetLayerVisibility()

    expect(store.layerVisibility.riskAreas).toBe(true)
  })

  it('tracks hovered, selected and spatial query results', () => {
    const store = useMapStore()

    store.setHoveredFeature({ kind: 'monitoring-station', id: 'station-001' })
    store.setSelectedFeature({ kind: 'risk-area', id: 'risk-001' })
    store.setSelectionResults(
      {
        type: 'polygon',
        coordinates: [
          [114.2, 30.5],
          [114.3, 30.5],
          [114.3, 30.6],
          [114.2, 30.5],
        ],
      },
      [{ kind: 'rescue-team', id: 'team-001', name: '江岸消防一中队', status: '出发' }],
    )

    expect(store.hoveredFeature?.id).toBe('station-001')
    expect(store.selectedFeature?.id).toBe('risk-001')
    expect(store.selectionResults).toHaveLength(1)
    expect(store.selectionSummary.rescueTeams).toBe(1)

    store.removeSelectionResult({ kind: 'rescue-team', id: 'team-001' })

    expect(store.selectionResults).toHaveLength(0)

    store.clearSelectionResults()

    expect(store.selectionGeometry).toBeNull()
    expect(store.selectionResults).toEqual([])
  })

  it('tracks spatial selection mode and active state', () => {
    const store = useMapStore()

    store.setSelectionMode('polygon')
    store.startSelecting()

    expect(store.selectionMode).toBe('polygon')
    expect(store.isSelecting).toBe(true)

    store.stopSelecting()

    expect(store.isSelecting).toBe(false)
  })
})
