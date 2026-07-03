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

    <div class="panel__content" :aria-hidden="isCollapsed" :inert="isCollapsed">
      <div class="panel__content-inner" :class="contentClass">
        <slot />
      </div>
    </div>
  </section>
</template>

<style scoped>
.panel {
  box-sizing: border-box;
  flex: 0 0 auto;
  min-height: 0;
  overflow: hidden;
  interpolate-size: allow-keywords;
  padding: 14px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(21 27 34 / 92%);
  transition: border-color 0.18s ease, background 0.18s ease;
}

.panel--fill {
  display: flex;
  flex-direction: column;
}

.panel--fill:not(.panel--collapsed) {
  flex: 1 1 0;
}

.panel--collapsed {
  flex: 0 0 auto;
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
  height: auto;
  min-height: 0;
  margin-top: 12px;
  overflow: hidden;
  opacity: 1;
  transition: height 0.24s ease, margin-top 0.24s ease, opacity 0.18s ease;
}

.panel--fill:not(.panel--collapsed) .panel__content {
  flex: 1 1 auto;
}

.panel__content-inner {
  min-height: 0;
}

.panel--fill:not(.panel--collapsed) .panel__content-inner {
  height: 100%;
}

.resource-panel__content {
  display: flex;
  min-height: 0;
  flex-direction: column;
  overflow: hidden;
}

.panel--collapsed .panel__content {
  height: 0;
  margin-top: 0;
  opacity: 0;
  pointer-events: none;
}

@media (max-width: 1180px) {
  .panel--fill:not(.panel--collapsed) {
    flex: 0 0 auto;
  }

  .panel--fill:not(.panel--collapsed) .panel__content {
    flex: 0 0 auto;
  }

  .panel--fill:not(.panel--collapsed) .panel__content-inner {
    height: auto;
  }
}
</style>
