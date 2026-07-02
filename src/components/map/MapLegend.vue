<template>
  <div class="map-legend" aria-label="地图图例">
    <span><i class="legend-dot legend-dot--normal" />正常</span>
    <span><i class="legend-dot legend-dot--warning" />预警</span>
    <span><i class="legend-dot legend-dot--critical" />危急</span>
    <span><i class="legend-line" />排水管网</span>
  </div>
</template>

<style scoped>
.map-legend {
  position: absolute;
  z-index: 1;
  top: 14px;
  right: 14px;
  display: grid;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid #28323d;
  border-radius: 8px;
  background: rgb(16 20 24 / 86%);
  backdrop-filter: blur(8px);
}

.map-legend span {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #d3deea;
  font-size: 12px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border: 2px solid #ffffff;
  border-radius: 50%;
}

.legend-dot--normal {
  background: #35c46f;
}

.legend-dot--warning {
  background: #f5b53f;
}

.legend-dot--critical {
  background: #f05b5b;
}

.legend-line {
  width: 18px;
  height: 0;
  border-top: 3px solid #35c46f;
}
</style>
