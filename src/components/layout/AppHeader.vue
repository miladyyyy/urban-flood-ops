<script setup lang="ts">
import { NButton, NIcon } from 'naive-ui'
import { MapOutline, RefreshOutline } from '@vicons/ionicons5'

defineProps<{
  loading: boolean
}>()

defineEmits<{
  refresh: []
}>()
</script>

<template>
  <header class="app-header">
    <div class="brand">
      <n-icon :size="24" class="brand__icon">
        <MapOutline />
      </n-icon>
      <div>
        <h1>城市防汛应急调度态势系统</h1>
        <p>武汉 · 防汛应急指挥态势</p>
      </div>
    </div>

    <div class="header-actions">
      <span class="phase-tag">态势总览</span>
      <n-button size="small" :loading="loading" @click="$emit('refresh')">
        <template #icon>
          <n-icon>
            <RefreshOutline />
          </n-icon>
        </template>
        刷新
      </n-button>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  height: 72px;
  padding: 0 24px;
  border-bottom: 1px solid #28323d;
  background: #151b22;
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

.header-actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 10px;
}

.phase-tag {
  padding: 5px 10px;
  border: 1px solid #31536d;
  border-radius: 999px;
  color: #9cd7ff;
  background: #132534;
  font-size: 12px;
}

@media (max-width: 720px) {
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
}
</style>
