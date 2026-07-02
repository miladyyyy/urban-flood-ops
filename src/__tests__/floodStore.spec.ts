import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { floodMockData } from '@/data/mockFloodData'
import { useFloodStore } from '@/stores/flood'

describe('useFloodStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('loads mock data and exposes summary metrics', async () => {
    const store = useFloodStore()

    await store.loadFloodData({ delayMs: 0 })

    expect(store.hasLoaded).toBe(true)
    expect(store.summary.monitoringStationTotal).toBe(floodMockData.monitoringStations.length)
    expect(store.summary.criticalRiskAreaTotal).toBeGreaterThan(0)
  })

  it('combines risk, rescue and station filters independently', () => {
    const store = useFloodStore()
    store.applyData(floodMockData)

    store.setFilters({
      riskLevels: ['critical'],
      rescueTeamTypes: ['municipal'],
      rescueTeamStatuses: ['standby'],
      monitoringStationStatuses: ['critical'],
    })

    expect(store.filteredRiskAreas.every((area) => area.level === 'critical')).toBe(true)
    expect(
      store.filteredRescueTeams.every(
        (team) => team.type === 'municipal' && team.status === 'standby',
      ),
    ).toBe(true)
    expect(store.filteredMonitoringStations.every((station) => station.status === 'critical')).toBe(
      true,
    )
  })

  it('tracks selected entity details and resets filters', () => {
    const store = useFloodStore()
    store.applyData(floodMockData)

    store.setFilters({ riskLevels: ['severe'] })
    store.selectEntity('risk-area', 'risk-001')

    expect(store.selectedEntityDetail?.name).toBe('江汉路地下通道积水点')

    store.resetFilters()
    store.clearSelectedEntity()

    expect(store.filters.riskLevels).toEqual([])
    expect(store.selectedEntityDetail).toBeNull()
  })
})
