export type Coordinate = [longitude: number, latitude: number]

export type FloodResourceKind =
  | 'monitoring-station'
  | 'risk-area'
  | 'rescue-team'
  | 'drainage-facility'

export type MonitoringStationType = 'rainfall' | 'water-level'

export type MonitoringStationStatus = 'normal' | 'warning' | 'critical'

export type RiskLevel = 'minor' | 'moderate' | 'severe' | 'critical'

export type DisposalStatus = 'reported' | 'dispatching' | 'handling' | 'controlled'

export type RescueTeamType = 'fire' | 'medical' | 'municipal' | 'armed-police'

export type RescueTeamStatus = 'standby' | 'departed' | 'arrived' | 'returning'

export type DrainageFacilityType = 'pump-station' | 'pipe-network'

export type DrainageFacilityStatus = 'running' | 'limited' | 'offline'

export interface TrendPoint {
  time: string
  value: number
}

export interface MonitoringStation {
  id: string
  kind: 'monitoring-station'
  name: string
  district: string
  type: MonitoringStationType
  position: Coordinate
  status: MonitoringStationStatus
  latestValue: number
  warningValue: number
  unit: 'mm/h' | 'm'
  updatedAt: string
  trend: TrendPoint[]
}

export interface RiskArea {
  id: string
  kind: 'risk-area'
  name: string
  district: string
  level: RiskLevel
  coordinates: Coordinate[]
  affectedArea: number
  affectedPopulation: number
  reportedAt: string
  source: 'field-report' | 'sensor'
  disposalStatus: DisposalStatus
  createdByUser?: boolean
}

export interface RescueTeam {
  id: string
  kind: 'rescue-team'
  name: string
  district: string
  type: RescueTeamType
  position: Coordinate
  status: RescueTeamStatus
  members: number
  vehicles: number
  contact: string
  targetRiskAreaId?: string
  updatedAt: string
}

export interface DrainageFacility {
  id: string
  kind: 'drainage-facility'
  name: string
  district: string
  type: DrainageFacilityType
  position?: Coordinate
  path?: Coordinate[]
  status: DrainageFacilityStatus
  capacity: number
  loadRate: number
  updatedAt: string
}

export interface FloodMockData {
  monitoringStations: MonitoringStation[]
  riskAreas: RiskArea[]
  rescueTeams: RescueTeam[]
  drainageFacilities: DrainageFacility[]
}

export type FloodEntity = MonitoringStation | RiskArea | RescueTeam | DrainageFacility
