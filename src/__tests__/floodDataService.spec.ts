import { describe, expect, it } from 'vitest'

import {
  MockServiceError,
  fetchDrainageFacilities,
  fetchFloodMockData,
  fetchMonitoringStations,
  fetchRescueTeams,
  fetchRiskAreas,
} from '@/services/floodDataService'

describe('floodDataService', () => {
  it('loads mock data with required business volumes', async () => {
    const data = await fetchFloodMockData({ delayMs: 0 })

    expect(data.monitoringStations.length).toBeGreaterThanOrEqual(30)
    expect(data.monitoringStations.length).toBeLessThanOrEqual(50)
    expect(data.riskAreas.length).toBeGreaterThanOrEqual(10)
    expect(data.riskAreas.length).toBeLessThanOrEqual(20)
    expect(data.rescueTeams.length).toBeGreaterThanOrEqual(10)
    expect(data.rescueTeams.length).toBeLessThanOrEqual(15)
    expect(data.drainageFacilities.length).toBeGreaterThanOrEqual(20)
    expect(data.drainageFacilities.length).toBeLessThanOrEqual(30)
  })

  it('loads each resource independently', async () => {
    const [stations, areas, teams, facilities] = await Promise.all([
      fetchMonitoringStations({ delayMs: 0 }),
      fetchRiskAreas({ delayMs: 0 }),
      fetchRescueTeams({ delayMs: 0 }),
      fetchDrainageFacilities({ delayMs: 0 }),
    ])

    expect(stations[0]?.kind).toBe('monitoring-station')
    expect(areas[0]?.kind).toBe('risk-area')
    expect(teams[0]?.kind).toBe('rescue-team')
    expect(facilities[0]?.kind).toBe('drainage-facility')
  })

  it('can simulate a request failure for retry flows', async () => {
    await expect(fetchMonitoringStations({ delayMs: 0, shouldFail: true })).rejects.toBeInstanceOf(
      MockServiceError,
    )
  })
})
