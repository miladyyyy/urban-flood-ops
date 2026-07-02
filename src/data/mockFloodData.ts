import type {
  Coordinate,
  DrainageFacility,
  DrainageFacilityStatus,
  DrainageFacilityType,
  FloodMockData,
  MonitoringStation,
  MonitoringStationStatus,
  MonitoringStationType,
  RescueTeam,
  RescueTeamStatus,
  RescueTeamType,
  RiskArea,
  RiskLevel,
} from '@/types/flood'

export const WUHAN_CENTER: Coordinate = [114.3055, 30.5928]

const districts = ['江岸区', '江汉区', '硚口区', '汉阳区', '武昌区', '洪山区', '青山区', '东西湖区']

const stationNames = [
  '汉口江滩',
  '后湖泵站',
  '航空路',
  '宗关',
  '龙阳湖',
  '钟家村',
  '黄鹤楼',
  '积玉桥',
  '徐东',
  '南湖',
  '光谷广场',
  '关山大道',
  '青山港',
  '武钢三号门',
  '金银湖',
  '常青花园',
  '梨园',
  '珞狮南路',
  '白沙洲',
  '杨泗港',
  '古田四路',
  '园博园',
  '汉阳客运站',
  '墨水湖',
  '中南路',
  '首义路',
  '欢乐大道',
  '仁和路',
  '吴家山',
  '径河',
  '江汉关',
  '二七路',
  '盘龙城',
  '豹澥',
  '汤逊湖',
  '杨春湖',
]

const riskAreaSeeds: Array<{
  name: string
  district: string
  center: Coordinate
  level: RiskLevel
  affectedArea: number
  affectedPopulation: number
}> = [
  {
    name: '江汉路地下通道积水点',
    district: '江汉区',
    center: [114.2862, 30.584],
    level: 'critical',
    affectedArea: 2.4,
    affectedPopulation: 3200,
  },
  {
    name: '后湖大道铁路桥涵洞',
    district: '江岸区',
    center: [114.316, 30.652],
    level: 'severe',
    affectedArea: 1.8,
    affectedPopulation: 2100,
  },
  {
    name: '南湖花园低洼片区',
    district: '洪山区',
    center: [114.338, 30.49],
    level: 'critical',
    affectedArea: 3.1,
    affectedPopulation: 5200,
  },
  {
    name: '光谷软件园东侧路段',
    district: '洪山区',
    center: [114.425, 30.477],
    level: 'moderate',
    affectedArea: 1.2,
    affectedPopulation: 1600,
  },
  {
    name: '汉阳大道五里墩路口',
    district: '汉阳区',
    center: [114.23, 30.55],
    level: 'severe',
    affectedArea: 1.6,
    affectedPopulation: 1800,
  },
  {
    name: '青山临江大道低洼区',
    district: '青山区',
    center: [114.395, 30.635],
    level: 'moderate',
    affectedArea: 1.1,
    affectedPopulation: 900,
  },
  {
    name: '金银湖环湖路积水区',
    district: '东西湖区',
    center: [114.18, 30.66],
    level: 'minor',
    affectedArea: 0.7,
    affectedPopulation: 520,
  },
  {
    name: '白沙洲大道下穿通道',
    district: '武昌区',
    center: [114.29, 30.47],
    level: 'severe',
    affectedArea: 1.9,
    affectedPopulation: 2400,
  },
  {
    name: '硚口古田片区内涝点',
    district: '硚口区',
    center: [114.205, 30.61],
    level: 'moderate',
    affectedArea: 1.4,
    affectedPopulation: 1500,
  },
  {
    name: '武昌火车站东广场',
    district: '武昌区',
    center: [114.317, 30.528],
    level: 'critical',
    affectedArea: 2.2,
    affectedPopulation: 4100,
  },
  {
    name: '汤逊湖社区周边',
    district: '洪山区',
    center: [114.39, 30.43],
    level: 'minor',
    affectedArea: 0.8,
    affectedPopulation: 640,
  },
  {
    name: '二七长江大桥匝道',
    district: '江岸区',
    center: [114.34, 30.62],
    level: 'moderate',
    affectedArea: 1.3,
    affectedPopulation: 1200,
  },
  {
    name: '墨水湖北路低洼带',
    district: '汉阳区',
    center: [114.215, 30.535],
    level: 'severe',
    affectedArea: 1.7,
    affectedPopulation: 2300,
  },
  {
    name: '杨春湖站南广场',
    district: '洪山区',
    center: [114.365, 30.61],
    level: 'minor',
    affectedArea: 0.6,
    affectedPopulation: 420,
  },
]

const teamSeeds: Array<{
  name: string
  district: string
  type: RescueTeamType
  position: Coordinate
  status: RescueTeamStatus
  members: number
  vehicles: number
  targetRiskAreaId?: string
}> = [
  {
    name: '江岸消防一中队',
    district: '江岸区',
    type: 'fire',
    position: [114.312, 30.626],
    status: 'departed',
    members: 18,
    vehicles: 4,
    targetRiskAreaId: 'risk-002',
  },
  {
    name: '江汉医疗救援队',
    district: '江汉区',
    type: 'medical',
    position: [114.276, 30.591],
    status: 'arrived',
    members: 12,
    vehicles: 3,
    targetRiskAreaId: 'risk-001',
  },
  {
    name: '硚口市政排涝队',
    district: '硚口区',
    type: 'municipal',
    position: [114.215, 30.597],
    status: 'standby',
    members: 22,
    vehicles: 5,
  },
  {
    name: '汉阳武警机动队',
    district: '汉阳区',
    type: 'armed-police',
    position: [114.235, 30.552],
    status: 'departed',
    members: 36,
    vehicles: 6,
    targetRiskAreaId: 'risk-005',
  },
  {
    name: '武昌消防二中队',
    district: '武昌区',
    type: 'fire',
    position: [114.315, 30.537],
    status: 'arrived',
    members: 20,
    vehicles: 4,
    targetRiskAreaId: 'risk-010',
  },
  {
    name: '洪山市政抢险队',
    district: '洪山区',
    type: 'municipal',
    position: [114.36, 30.49],
    status: 'departed',
    members: 28,
    vehicles: 7,
    targetRiskAreaId: 'risk-003',
  },
  {
    name: '光谷医疗支援队',
    district: '洪山区',
    type: 'medical',
    position: [114.425, 30.5],
    status: 'standby',
    members: 10,
    vehicles: 2,
  },
  {
    name: '青山消防救援站',
    district: '青山区',
    type: 'fire',
    position: [114.39, 30.625],
    status: 'returning',
    members: 16,
    vehicles: 3,
  },
  {
    name: '东西湖排涝队',
    district: '东西湖区',
    type: 'municipal',
    position: [114.18, 30.64],
    status: 'departed',
    members: 24,
    vehicles: 6,
    targetRiskAreaId: 'risk-007',
  },
  {
    name: '白沙洲联合救援队',
    district: '武昌区',
    type: 'armed-police',
    position: [114.285, 30.485],
    status: 'arrived',
    members: 42,
    vehicles: 8,
    targetRiskAreaId: 'risk-008',
  },
  {
    name: '二七路医疗分队',
    district: '江岸区',
    type: 'medical',
    position: [114.335, 30.612],
    status: 'departed',
    members: 9,
    vehicles: 2,
    targetRiskAreaId: 'risk-012',
  },
  {
    name: '汤逊湖市政支队',
    district: '洪山区',
    type: 'municipal',
    position: [114.385, 30.438],
    status: 'standby',
    members: 18,
    vehicles: 4,
  },
]

function pick<T>(items: readonly T[], index: number): T {
  return items[index % items.length] as T
}

function offsetCoordinate(index: number): Coordinate {
  // 让站点和设施围绕武汉中心呈环状扩散，保证 mock 数据既集中在城市范围内又不会重叠成一团。
  const ring = Math.floor(index / 8) + 1
  const angle = (index * 47 * Math.PI) / 180
  const longitude = WUHAN_CENTER[0] + Math.cos(angle) * 0.028 * ring
  const latitude = WUHAN_CENTER[1] + Math.sin(angle) * 0.022 * ring

  return [Number(longitude.toFixed(6)), Number(latitude.toFixed(6))]
}

function squarePolygon(center: Coordinate, radius: number): Coordinate[] {
  // 用略不规则的闭合四边形模拟积水影响面，满足 OpenLayers Polygon 首尾闭合要求。
  const [longitude, latitude] = center

  return [
    [Number((longitude - radius).toFixed(6)), Number((latitude - radius * 0.72).toFixed(6))],
    [Number((longitude + radius * 0.92).toFixed(6)), Number((latitude - radius * 0.62).toFixed(6))],
    [Number((longitude + radius).toFixed(6)), Number((latitude + radius * 0.78).toFixed(6))],
    [Number((longitude - radius * 0.82).toFixed(6)), Number((latitude + radius).toFixed(6))],
    [Number((longitude - radius).toFixed(6)), Number((latitude - radius * 0.72).toFixed(6))],
  ]
}

function makeTrend(index: number, type: MonitoringStationType) {
  // 趋势值叠加波动和上涨量，用来模拟汛期雨量/水位逐小时变化。
  return Array.from({ length: 8 }, (_, trendIndex) => {
    const baseline = type === 'rainfall' ? 12 : 25.2
    const wave = Math.sin((index + trendIndex) * 0.8) * (type === 'rainfall' ? 8 : 0.35)
    const rise = trendIndex * (type === 'rainfall' ? 2.8 : 0.08)

    return {
      time: `${String(8 + trendIndex).padStart(2, '0')}:00`,
      value: Number((baseline + wave + rise + (index % 5)).toFixed(type === 'rainfall' ? 1 : 2)),
    }
  })
}

function stationStatus(latestValue: number, warningValue: number): MonitoringStationStatus {
  // 以警戒值比例划分状态，便于后续地图样式和筛选面板共用同一状态语义。
  if (latestValue >= warningValue * 1.15) {
    return 'critical'
  }

  if (latestValue >= warningValue * 0.85) {
    return 'warning'
  }

  return 'normal'
}

export const monitoringStations: MonitoringStation[] = stationNames.map((name, index) => {
  const type: MonitoringStationType = index % 3 === 0 ? 'water-level' : 'rainfall'
  const warningValue = type === 'rainfall' ? 45 : 27.3
  const trend = makeTrend(index, type)
  const lastTrend = trend[trend.length - 1]
  const latestValue = lastTrend?.value ?? warningValue * 0.6

  return {
    id: `station-${String(index + 1).padStart(3, '0')}`,
    kind: 'monitoring-station',
    name: `${name}${type === 'rainfall' ? '雨量站' : '水位站'}`,
    district: pick(districts, index),
    type,
    position: offsetCoordinate(index),
    status: stationStatus(latestValue, warningValue),
    latestValue,
    warningValue,
    unit: type === 'rainfall' ? 'mm/h' : 'm',
    updatedAt: `2026-07-02 ${String(15 - (index % 4)).padStart(2, '0')}:${String((index * 7) % 60).padStart(2, '0')}`,
    trend,
  }
})

export const riskAreas: RiskArea[] = riskAreaSeeds.map((area, index) => ({
  id: `risk-${String(index + 1).padStart(3, '0')}`,
  kind: 'risk-area',
  name: area.name,
  district: area.district,
  level: area.level,
  coordinates: squarePolygon(area.center, 0.006 + (index % 4) * 0.0015),
  affectedArea: area.affectedArea,
  affectedPopulation: area.affectedPopulation,
  reportedAt: `2026-07-02 ${String(9 + (index % 7)).padStart(2, '0')}:${String((index * 11) % 60).padStart(2, '0')}`,
  source: index % 3 === 0 ? 'sensor' : 'field-report',
  disposalStatus: pick(['reported', 'dispatching', 'handling', 'controlled'] as const, index),
}))

export const rescueTeams: RescueTeam[] = teamSeeds.map((team, index) => ({
  id: `team-${String(index + 1).padStart(3, '0')}`,
  kind: 'rescue-team',
  name: team.name,
  district: team.district,
  type: team.type,
  position: team.position,
  status: team.status,
  members: team.members,
  vehicles: team.vehicles,
  contact: `13${String(800000000 + index * 73921).slice(0, 9)}`,
  targetRiskAreaId: team.targetRiskAreaId,
  updatedAt: `2026-07-02 ${String(14 + (index % 3)).padStart(2, '0')}:${String((index * 13) % 60).padStart(2, '0')}`,
}))

export const drainageFacilities: DrainageFacility[] = Array.from({ length: 24 }, (_, index) => {
  const type: DrainageFacilityType = index % 4 === 0 ? 'pipe-network' : 'pump-station'
  const position = offsetCoordinate(index + 9)
  const status: DrainageFacilityStatus = pick(['running', 'limited', 'offline'] as const, index + 1)
  const loadRate = Math.min(96, 48 + ((index * 9) % 54))

  return {
    id: `drainage-${String(index + 1).padStart(3, '0')}`,
    kind: 'drainage-facility',
    name: `${pick(districts, index)}${type === 'pump-station' ? '排水泵站' : '主干管网'}-${index + 1}`,
    district: pick(districts, index),
    type,
    position: type === 'pump-station' ? position : undefined,
    path:
      type === 'pipe-network'
        ? [
            [Number((position[0] - 0.01).toFixed(6)), Number((position[1] - 0.006).toFixed(6))],
            position,
            [Number((position[0] + 0.012).toFixed(6)), Number((position[1] + 0.004).toFixed(6))],
          ]
        : undefined,
    status,
    capacity: 1200 + (index % 6) * 260,
    loadRate,
    updatedAt: `2026-07-02 ${String(13 + (index % 5)).padStart(2, '0')}:${String((index * 5) % 60).padStart(2, '0')}`,
  }
})

export const floodMockData: FloodMockData = {
  monitoringStations,
  riskAreas,
  rescueTeams,
  drainageFacilities,
}
