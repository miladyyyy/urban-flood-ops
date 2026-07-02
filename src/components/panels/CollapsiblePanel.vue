<script setup lang="ts">
import { ref, type Component } from 'vue'
import { NButton, NIcon } from 'naive-ui'
import { ChevronDownOutline, ChevronUpOutline } from '@vicons/ionicons5'

const props = withDefaults(
  defineProps<{
    title: string
    icon: Component
    defaultCollapsed?: boolean
    contentClass?: string
    fill?: boolean
  }>(),
  {
    defaultCollapsed: false,
    contentClass: '',
    fill: false,
  },
)

const isCollapsed = ref(props.defaultCollapsed)

function toggleCollapsed() {
  isCollapsed.value = !isCollapsed.value
}
</script>

<template>
  <section class="panel" :class="{ 'panel--collapsed': isCollapsed, 'panel--fill': fill }">
    <button
      class="panel__header"
      type="button"
      :aria-expanded="!isCollapsed"
      :title="isCollapsed ? `展开${title}` : `折叠${title}`"
      @click="toggleCollapsed"
    >
      <span class="panel__title">
        <n-icon>
          <component :is="icon" />
        </n-icon>
        {{ title }}
      </span>

      <span class="panel__actions" @click.stop>
        <slot name="actions" :collapsed="isCollapsed" />
        <n-button text circle size="small" tabindex="-1" @click="toggleCollapsed">
          <template #icon>
            <n-icon>
              <ChevronDownOutline v-if="isCollapsed" />
              <ChevronUpOutline v-else />
            </n-icon>
          </template>
        </n-button>
      </span>
    </button>

    <div v-show="!isCollapsed" class="panel__content" :class="contentClass">
      <slot />
    </div>
  </section>
</template>

<style scoped>
.panel {
  min-height: 0;
  padding: 14px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(21 27 34 / 92%);
}

.panel--fill {
  display: flex;
  flex-direction: column;
}

.panel__header {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  text-align: left;
  cursor: pointer;
}

.panel__header:hover .panel__title {
  color: #9cd7ff;
}

.panel__title {
  display: flex;
  min-width: 0;
  align-items: center;
  gap: 6px;
  color: #f5f8fb;
  font-size: 15px;
  font-weight: 700;
  transition: color 0.15s ease;
}

.panel__actions {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 6px;
}

.panel__content {
  min-height: 0;
  margin-top: 12px;
}

.resource-panel__content {
  display: flex;
  flex: 1;
  flex-direction: column;
}

.panel--collapsed .panel__content {
  margin-top: 0;
}
</style>
