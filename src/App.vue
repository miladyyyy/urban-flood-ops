<script setup lang="ts">
import { NConfigProvider, NIcon, NLayout, NLayoutContent, NLayoutHeader, darkTheme } from 'naive-ui'
import { MapOutline } from '@vicons/ionicons5'
import { naiveThemeOverrides } from '@/styles/naive-theme'
</script>

<template>
  <n-config-provider :theme="darkTheme" :theme-overrides="naiveThemeOverrides">
    <n-layout class="app-shell" position="absolute">
      <n-layout-header class="app-header" bordered>
        <div class="brand">
          <n-icon :size="24" class="brand__icon">
            <MapOutline />
          </n-icon>
          <div>
            <h1>城市防汛应急调度态势系统</h1>
            <p>Vue 3 + TypeScript + OpenLayers + Pinia + Naive UI</p>
          </div>
        </div>
        <span class="phase-tag">第一阶段基线</span>
      </n-layout-header>

      <n-layout-content class="app-content">
        <section class="workspace-placeholder" aria-label="系统建设状态">
          <p class="workspace-placeholder__eyebrow">Implementation baseline</p>
          <h2>工程依赖、全局样式和应用外壳已就绪</h2>
          <p>下一阶段将接入 mock 数据、Pinia 业务状态和 OpenLayers 地图初始化能力。</p>
        </section>
      </n-layout-content>
    </n-layout>
  </n-config-provider>
</template>

<style scoped>
.app-shell {
  min-width: 320px;
  background: #101418;
}

.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  height: 72px;
  padding: 0 24px;
}

.brand {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 12px;
}

.brand__icon {
  flex: 0 0 auto;
  color: #43adf5;
}

.brand h1 {
  margin: 0;
  overflow: hidden;
  color: #f5f8fb;
  font-size: 18px;
  font-weight: 700;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.brand p {
  margin: 3px 0 0;
  color: #8fa1b3;
  font-size: 12px;
  line-height: 1.4;
}

.phase-tag {
  flex: 0 0 auto;
  padding: 5px 10px;
  border: 1px solid #31536d;
  border-radius: 999px;
  color: #9cd7ff;
  background: #132534;
  font-size: 12px;
}

.app-content {
  height: calc(100vh - 72px);
  padding: 24px;
  background:
    linear-gradient(90deg, rgb(255 255 255 / 4%) 1px, transparent 1px),
    linear-gradient(rgb(255 255 255 / 4%) 1px, transparent 1px), #101418;
  background-size: 40px 40px;
}

.workspace-placeholder {
  display: grid;
  width: min(720px, 100%);
  min-height: 240px;
  align-content: center;
  padding: 28px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(21 27 34 / 92%);
}

.workspace-placeholder__eyebrow {
  margin: 0 0 8px;
  color: #43adf5;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
}

.workspace-placeholder h2 {
  margin: 0;
  color: #f5f8fb;
  font-size: 24px;
  line-height: 1.35;
}

.workspace-placeholder p {
  max-width: 560px;
  margin: 12px 0 0;
  color: #a9b8c7;
  font-size: 14px;
  line-height: 1.7;
}

@media (max-width: 640px) {
  .app-header {
    height: auto;
    min-height: 72px;
    align-items: flex-start;
    flex-direction: column;
    gap: 10px;
    padding: 14px 16px;
  }

  .brand h1 {
    white-space: normal;
  }

  .app-content {
    height: calc(100vh - 104px);
    padding: 16px;
  }
}
</style>
