import {
  drainageFacilities,
  floodMockData,
  monitoringStations,
  rescueTeams,
  riskAreas,
} from '@/data/mockFloodData'
import type {
  DrainageFacility,
  FloodMockData,
  MonitoringStation,
  RescueTeam,
  RiskArea,
} from '@/types/flood'

export interface MockRequestOptions {
  delayMs?: number
  shouldFail?: boolean
}

export class MockServiceError extends Error {
  constructor(resourceName: string) {
    super(`${resourceName} 数据加载失败`)
    this.name = 'MockServiceError'
  }
}

function cloneData<T>(data: T): T {
  return structuredClone(data)
}

function simulateRequest<T>(
  resourceName: string,
  data: T,
  options: MockRequestOptions = {},
): Promise<T> {
  const { delayMs = 320, shouldFail = false } = options

  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      if (shouldFail) {
        reject(new MockServiceError(resourceName))
        return
      }

      resolve(cloneData(data))
    }, delayMs)
  })
}

export function fetchMonitoringStations(
  options?: MockRequestOptions,
): Promise<MonitoringStation[]> {
  return simulateRequest('监测站点', monitoringStations, options)
}

export function fetchRiskAreas(options?: MockRequestOptions): Promise<RiskArea[]> {
  return simulateRequest('积水险情区域', riskAreas, options)
}

export function fetchRescueTeams(options?: MockRequestOptions): Promise<RescueTeam[]> {
  return simulateRequest('救援队伍', rescueTeams, options)
}

export function fetchDrainageFacilities(options?: MockRequestOptions): Promise<DrainageFacility[]> {
  return simulateRequest('排水设施', drainageFacilities, options)
}

export function fetchFloodMockData(options?: MockRequestOptions): Promise<FloodMockData> {
  return simulateRequest('防汛态势', floodMockData, options)
}
