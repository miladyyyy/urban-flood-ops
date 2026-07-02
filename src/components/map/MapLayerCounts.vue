<script setup lang="ts">
defineProps<{
  monitoringStations: number
  riskAreas: number
  rescueTeams: number
  drainageFacilities: number
}>()
</script>

<template>
  <div class="map-layer-counts" aria-label="地图对象统计">
    <div>
      <strong>{{ monitoringStations }}</strong>
      <span>站点</span>
    </div>
    <div>
      <strong>{{ riskAreas }}</strong>
      <span>险情</span>
    </div>
    <div>
      <strong>{{ rescueTeams }}</strong>
      <span>队伍</span>
    </div>
    <div>
      <strong>{{ drainageFacilities }}</strong>
      <span>设施</span>
    </div>
  </div>
</template>

<style scoped>
.map-layer-counts {
  position: absolute;
  z-index: 1;
  right: 14px;
  bottom: 52px;
  display: grid;
  grid-template-columns: repeat(4, 58px);
  padding: 10px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(16 20 24 / 86%);
  backdrop-filter: blur(8px);
}

.map-layer-counts div {
  text-align: center;
}

.map-layer-counts strong,
.map-layer-counts span {
  display: block;
}

.map-layer-counts strong {
  color: #f5f8fb;
  font-size: 18px;
  line-height: 1;
}

.map-layer-counts span {
  margin-top: 4px;
  color: #91a4b7;
  font-size: 12px;
}
</style>
