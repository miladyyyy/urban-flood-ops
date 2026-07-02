import type {
  DrainageFacilityStatus,
  DrainageFacilityType,
  FloodEntity,
  FloodResourceKind,
  MonitoringStationStatus,
  MonitoringStationType,
  RescueTeamStatus,
  RescueTeamType,
  RiskLevel,
} from '@/types/flood'

export const resourceKindLabels: Record<FloodResourceKind, string> = {
  'monitoring-station': '监测站点',
  'risk-area': '积水险情',
  'rescue-team': '救援队伍',
  'drainage-facility': '排水设施',
}

export const monitoringStationTypeLabels: Record<MonitoringStationType, string> = {
  rainfall: '雨量站',
  'water-level': '水位站',
}

export const monitoringStationStatusLabels: Record<MonitoringStationStatus, string> = {
  normal: '正常',
  warning: '预警',
  critical: '超警戒',
}

export const riskLevelLabels: Record<RiskLevel, string> = {
  minor: '一般',
  moderate: '较重',
  severe: '严重',
  critical: '危急',
}

export const rescueTeamTypeLabels: Record<RescueTeamType, string> = {
  fire: '消防',
  medical: '医疗',
  municipal: '市政',
  'armed-police': '武警',
}

export const rescueTeamStatusLabels: Record<RescueTeamStatus, string> = {
  standby: '待命',
  departed: '出发',
  arrived: '到达',
  returning: '返回',
}

export const drainageFacilityTypeLabels: Record<DrainageFacilityType, string> = {
  'pump-station': '排水泵站',
  'pipe-network': '排水管网',
}

export const drainageFacilityStatusLabels: Record<DrainageFacilityStatus, string> = {
  running: '运行',
  limited: '受限',
  offline: '离线',
}

export const statusToneMap = {
  normal: 'success',
  warning: 'warning',
  critical: 'error',
  minor: 'info',
  moderate: 'warning',
  severe: 'error',
  standby: 'success',
  departed: 'info',
  arrived: 'success',
  returning: 'default',
  running: 'success',
  limited: 'warning',
  offline: 'error',
} as const

export function getEntitySubtitle(entity: FloodEntity): string {
  if (entity.kind === 'monitoring-station') {
    return `${entity.district} · ${monitoringStationTypeLabels[entity.type]} · ${entity.latestValue}${entity.unit}`
  }

  if (entity.kind === 'risk-area') {
    return `${entity.district} · ${riskLevelLabels[entity.level]} · 影响 ${entity.affectedPopulation} 人`
  }

  if (entity.kind === 'rescue-team') {
    return `${entity.district} · ${rescueTeamTypeLabels[entity.type]} · ${entity.members} 人 ${entity.vehicles} 车`
  }

  return `${entity.district} · ${drainageFacilityTypeLabels[entity.type]} · 负载 ${entity.loadRate}%`
}

export function getEntityStatus(entity: FloodEntity): string {
  if (entity.kind === 'monitoring-station') {
    return monitoringStationStatusLabels[entity.status]
  }

  if (entity.kind === 'risk-area') {
    return riskLevelLabels[entity.level]
  }

  if (entity.kind === 'rescue-team') {
    return rescueTeamStatusLabels[entity.status]
  }

  return drainageFacilityStatusLabels[entity.status]
}

export function getEntityStatusTone(entity: FloodEntity) {
  return statusToneMap[entity.kind === 'risk-area' ? entity.level : entity.status]
}
