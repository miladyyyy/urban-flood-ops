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
  // 返回独立副本，避免页面侧误改静态 mock 源数据，影响后续重试或测试断言。
  return structuredClone(data)
}

function simulateRequest<T>(
  resourceName: string,
  data: T,
  options: MockRequestOptions = {},
): Promise<T> {
  const { delayMs = 320, shouldFail = false } = options

  // 用统一的模拟请求入口承载加载态、错误态和重试流程，后续替换真实接口时只需收敛这里。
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
