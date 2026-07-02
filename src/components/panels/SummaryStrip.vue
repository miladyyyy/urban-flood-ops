<script setup lang="ts">
import { NIcon } from 'naive-ui'
import { AlertCircleOutline, BusinessOutline, PeopleOutline, RainyOutline } from '@vicons/ionicons5'

import { useFloodStore } from '@/stores/flood'

const floodStore = useFloodStore()

const cards = [
  {
    label: '监测站点',
    totalKey: 'monitoringStationTotal',
    dangerKey: 'warningStationTotal',
    dangerLabel: '异常',
    icon: RainyOutline,
  },
  {
    label: '积水险情',
    totalKey: 'riskAreaTotal',
    dangerKey: 'criticalRiskAreaTotal',
    dangerLabel: '危急',
    icon: AlertCircleOutline,
  },
  {
    label: '救援队伍',
    totalKey: 'rescueTeamTotal',
    dangerKey: 'availableRescueTeamTotal',
    dangerLabel: '待命',
    icon: PeopleOutline,
  },
  {
    label: '排水设施',
    totalKey: 'drainageFacilityTotal',
    dangerKey: 'limitedDrainageFacilityTotal',
    dangerLabel: '受限',
    icon: BusinessOutline,
  },
] as const
</script>

<template>
  <section class="summary-strip" aria-label="防汛资源统计">
    <article v-for="card in cards" :key="card.label" class="summary-card">
      <n-icon :size="22" class="summary-card__icon">
        <component :is="card.icon" />
      </n-icon>
      <div>
        <p>{{ card.label }}</p>
        <strong>{{ floodStore.summary[card.totalKey] }}</strong>
        <span>{{ card.dangerLabel }} {{ floodStore.summary[card.dangerKey] }}</span>
      </div>
    </article>
  </section>
</template>

<style scoped>
.summary-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
  min-height: 82px;
  padding: 14px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(21 27 34 / 92%);
}

.summary-card__icon {
  flex: 0 0 auto;
  color: #43adf5;
}

.summary-card p {
  margin: 0;
  color: #91a4b7;
  font-size: 12px;
}

.summary-card strong {
  display: inline-block;
  margin-top: 4px;
  color: #f5f8fb;
  font-size: 24px;
  line-height: 1;
}

.summary-card span {
  margin-left: 8px;
  color: #f5b53f;
  font-size: 12px;
}

@media (max-width: 1100px) {
  .summary-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 620px) {
  .summary-strip {
    grid-template-columns: 1fr;
  }
}
</style>
