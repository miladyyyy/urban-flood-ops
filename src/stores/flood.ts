import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { fetchFloodMockData, type MockRequestOptions } from '@/services/floodDataService'
import type {
  DrainageFacility,
  FloodEntity,
  FloodMockData,
  FloodResourceKind,
  MonitoringStation,
  MonitoringStationStatus,
  RescueTeam,
  RescueTeamStatus,
  RescueTeamType,
  RiskArea,
  RiskLevel,
} from '@/types/flood'

export interface FloodFilters {
  riskLevels: RiskLevel[]
  rescueTeamTypes: RescueTeamType[]
  rescueTeamStatuses: RescueTeamStatus[]
  monitoringStationStatuses: MonitoringStationStatus[]
}

export interface SelectedFloodEntity {
  kind: FloodResourceKind
  id: string
}

const emptyFilters = (): FloodFilters => ({
  riskLevels: [],
  rescueTeamTypes: [],
  rescueTeamStatuses: [],
  monitoringStationStatuses: [],
})

export const useFloodStore = defineStore('flood', () => {
  const monitoringStations = ref<MonitoringStation[]>([])
  const riskAreas = ref<RiskArea[]>([])
  const rescueTeams = ref<RescueTeam[]>([])
  const drainageFacilities = ref<DrainageFacility[]>([])
  const filters = ref<FloodFilters>(emptyFilters())
  const selectedEntity = ref<SelectedFloodEntity | null>(null)
  const isLoading = ref(false)
  const errorMessage = ref<string | null>(null)

  const hasLoaded = computed(
    () =>
      monitoringStations.value.length > 0 ||
      riskAreas.value.length > 0 ||
      rescueTeams.value.length > 0 ||
      drainageFacilities.value.length > 0,
  )

  const filteredMonitoringStations = computed(() => {
    const statuses = filters.value.monitoringStationStatuses

    if (statuses.length === 0) {
      return monitoringStations.value
    }

    return monitoringStations.value.filter((station) => statuses.includes(station.status))
  })

  const filteredRiskAreas = computed(() => {
    const levels = filters.value.riskLevels

    if (levels.length === 0) {
      return riskAreas.value
    }

    return riskAreas.value.filter((area) => levels.includes(area.level))
  })

  const filteredRescueTeams = computed(() => {
    const types = filters.value.rescueTeamTypes
    const statuses = filters.value.rescueTeamStatuses

    return rescueTeams.value.filter((team) => {
      const matchesType = types.length === 0 || types.includes(team.type)
      const matchesStatus = statuses.length === 0 || statuses.includes(team.status)

      return matchesType && matchesStatus
    })
  })

  const filteredDrainageFacilities = computed(() => drainageFacilities.value)

  const filteredEntities = computed<FloodEntity[]>(() => [
    ...filteredMonitoringStations.value,
    ...filteredRiskAreas.value,
    ...filteredRescueTeams.value,
    ...filteredDrainageFacilities.value,
  ])

  const selectedEntityDetail = computed<FloodEntity | null>(() => {
    if (!selectedEntity.value) {
      return null
    }

    return findEntity(selectedEntity.value.kind, selectedEntity.value.id)
  })

  const summary = computed(() => ({
    monitoringStationTotal: monitoringStations.value.length,
    warningStationTotal: monitoringStations.value.filter((station) => station.status !== 'normal')
      .length,
    riskAreaTotal: riskAreas.value.length,
    criticalRiskAreaTotal: riskAreas.value.filter((area) => area.level === 'critical').length,
    rescueTeamTotal: rescueTeams.value.length,
    availableRescueTeamTotal: rescueTeams.value.filter((team) => team.status === 'standby').length,
    drainageFacilityTotal: drainageFacilities.value.length,
    limitedDrainageFacilityTotal: drainageFacilities.value.filter(
      (facility) => facility.status !== 'running',
    ).length,
  }))

  function applyData(data: FloodMockData) {
    monitoringStations.value = data.monitoringStations
    riskAreas.value = data.riskAreas
    rescueTeams.value = data.rescueTeams
    drainageFacilities.value = data.drainageFacilities
  }

  async function loadFloodData(options?: MockRequestOptions) {
    isLoading.value = true
    errorMessage.value = null

    try {
      const data = await fetchFloodMockData(options)
      applyData(data)
    } catch (error) {
      errorMessage.value = error instanceof Error ? error.message : '防汛态势数据加载失败'
      throw error
    } finally {
      isLoading.value = false
    }
  }

  function setFilters(nextFilters: Partial<FloodFilters>) {
    filters.value = {
      ...filters.value,
      ...nextFilters,
    }
  }

  function resetFilters() {
    filters.value = emptyFilters()
  }

  function selectEntity(kind: FloodResourceKind, id: string) {
    selectedEntity.value = { kind, id }
  }

  function clearSelectedEntity() {
    selectedEntity.value = null
  }

  function findEntity(kind: FloodResourceKind, id: string): FloodEntity | null {
    const collections: Record<FloodResourceKind, FloodEntity[]> = {
      'monitoring-station': monitoringStations.value,
      'risk-area': riskAreas.value,
      'rescue-team': rescueTeams.value,
      'drainage-facility': drainageFacilities.value,
    }

    return collections[kind].find((entity) => entity.id === id) ?? null
  }

  return {
    monitoringStations,
    riskAreas,
    rescueTeams,
    drainageFacilities,
    filters,
    selectedEntity,
    isLoading,
    errorMessage,
    hasLoaded,
    filteredMonitoringStations,
    filteredRiskAreas,
    filteredRescueTeams,
    filteredDrainageFacilities,
    filteredEntities,
    selectedEntityDetail,
    summary,
    applyData,
    loadFloodData,
    setFilters,
    resetFilters,
    selectEntity,
    clearSelectedEntity,
    findEntity,
  }
})
