<script setup lang="ts">
import { onMounted } from 'vue'
import {
  NConfigProvider,
  NLayout,
  NLayoutContent,
  NResult,
  NSpin,
  darkTheme,
  dateZhCN,
  zhCN,
} from 'naive-ui'

import AppHeader from '@/components/layout/AppHeader.vue'
import MapStage from '@/components/map/MapStage.vue'
import DetailPanel from '@/components/panels/DetailPanel.vue'
import FilterPanel from '@/components/panels/FilterPanel.vue'
import LayerControlPanel from '@/components/panels/LayerControlPanel.vue'
import ResourceListPanel from '@/components/panels/ResourceListPanel.vue'
import SummaryStrip from '@/components/panels/SummaryStrip.vue'
import { naiveThemeOverrides } from '@/styles/naive-theme'
import { useFloodStore } from '@/stores/flood'

const floodStore = useFloodStore()

async function loadData() {
  try {
    await floodStore.loadFloodData()
  } catch {
    // Error message is stored in Pinia for the error result and retry action.
  }
}

onMounted(() => {
  void loadData()
})
</script>

<template>
  <n-config-provider
    :theme="darkTheme"
    :theme-overrides="naiveThemeOverrides"
    :locale="zhCN"
    :date-locale="dateZhCN"
  >
    <n-layout class="app-shell" position="absolute">
      <AppHeader :loading="floodStore.isLoading" @refresh="loadData" />

      <n-layout-content class="app-content">
        <n-result
          v-if="floodStore.errorMessage"
          class="app-result"
          status="error"
          title="数据加载失败"
          :description="floodStore.errorMessage"
        >
          <template #footer>
            <button class="retry-button" type="button" @click="loadData">重试</button>
          </template>
        </n-result>

        <n-spin v-else :show="floodStore.isLoading && !floodStore.hasLoaded" class="app-spin">
          <main class="dashboard" aria-label="城市防汛应急调度态势系统">
            <SummaryStrip />

            <div class="dashboard__body">
              <div class="dashboard__map">
                <MapStage />
                <DetailPanel />
              </div>

              <aside class="dashboard__side" aria-label="控制面板">
                <LayerControlPanel />
                <FilterPanel />
                <ResourceListPanel />
              </aside>
            </div>
          </main>
        </n-spin>
      </n-layout-content>
    </n-layout>
  </n-config-provider>
</template>

<style scoped>
.app-shell {
  min-width: 320px;
  background: #101418;
}

.app-content {
  height: calc(100vh - 72px);
  padding: 16px;
  background:
    linear-gradient(90deg, rgb(255 255 255 / 4%) 1px, transparent 1px),
    linear-gradient(rgb(255 255 255 / 4%) 1px, transparent 1px), #101418;
  background-size: 40px 40px;
}

.app-spin,
.app-spin :deep(.n-spin-content) {
  height: 100%;
}

.app-result {
  display: grid;
  height: 100%;
  place-items: center;
}

.retry-button {
  min-width: 88px;
  height: 32px;
  border: 1px solid #1f9cf0;
  border-radius: 6px;
  color: #e8f5ff;
  background: #1479bd;
  cursor: pointer;
}

.dashboard {
  display: grid;
  height: 100%;
  grid-template-rows: auto minmax(0, 1fr);
  gap: 14px;
}

.dashboard__body {
  display: grid;
  min-height: 0;
  grid-template-columns: minmax(0, 1fr) 360px;
  gap: 14px;
}

.dashboard__map {
  display: grid;
  min-width: 0;
  min-height: 0;
  grid-template-rows: minmax(360px, 1fr) auto;
  gap: 14px;
}

.dashboard__side {
  display: flex;
  min-width: 0;
  min-height: 0;
  flex-direction: column;
  gap: 14px;
  overflow: auto;
  padding-right: 2px;
  overscroll-behavior: contain;
}

@media (max-width: 1180px) {
  .app-content {
    overflow: auto;
  }

  .dashboard {
    height: auto;
    min-height: 100%;
  }

  .dashboard__body {
    grid-template-columns: 1fr;
  }

  .dashboard__side {
    min-height: 0;
    overflow: visible;
    padding-right: 0;
    overscroll-behavior: auto;
  }
}

@media (max-width: 720px) {
  .app-content {
    height: calc(100vh - 104px);
    padding: 16px;
  }
}
</style>
