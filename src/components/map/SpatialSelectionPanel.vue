<script setup lang="ts">
import { computed } from 'vue'
import { NRadioButton, NRadioGroup } from 'naive-ui'

import type { SelectionMode } from '@/stores/map'

const props = defineProps<{
  mode: SelectionMode
}>()

const emit = defineEmits<{
  changeMode: [mode: SelectionMode]
}>()

const drawHint = computed(() =>
  props.mode === 'box' ? '点击确定查询矩形' : '单击添加点，双击完成圈选',
)
</script>

<template>
  <div class="spatial-selection-panel" @pointerdown.stop @mousedown.stop @click.stop>
    <strong>空间选择</strong>
    <span>{{ drawHint }}</span>
    <n-radio-group
      class="spatial-selection-panel__mode"
      :value="props.mode"
      size="small"
      @update:value="(value) => emit('changeMode', value as SelectionMode)"
    >
      <n-radio-button value="box">矩形</n-radio-button>
      <n-radio-button value="polygon">多边形</n-radio-button>
    </n-radio-group>
  </div>
</template>

<style scoped>
.spatial-selection-panel {
  position: absolute;
  z-index: 1;
  top: 72px;
  left: 14px;
  max-width: min(300px, calc(100% - 28px));
  padding: 10px 12px;
  border: 1px solid #1f9cf0;
  border-radius: 8px;
  background: rgb(16 32 45 / 90%);
  backdrop-filter: blur(8px);
}

.spatial-selection-panel strong,
.spatial-selection-panel span {
  display: block;
}

.spatial-selection-panel strong {
  color: #f5f8fb;
  font-size: 13px;
}

.spatial-selection-panel span {
  margin-top: 3px;
  color: #9cd7ff;
  font-size: 12px;
}

.spatial-selection-panel__mode {
  margin-top: 10px;
}

.spatial-selection-panel__mode :deep(.n-radio-button) {
  min-width: 74px;
  text-align: center;
}
</style>
