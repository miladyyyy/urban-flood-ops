# 城市防汛应急调度态势系统

基于 Vue 3、TypeScript、OpenLayers、Pinia 和 Naive UI 构建的城市防汛应急调度态势系统 Demo。系统围绕武汉市模拟汛期应急指挥场景，在地图上展示监测站点、积水险情区域、救援队伍和排水设施，帮助指挥人员快速判断风险点、救援力量分布和资源状态。

## 技术选型

- Vue 3 + Composition API：适合拆分地图、面板、列表等高交互组件。
- TypeScript：为监测站、险情区域、救援队伍、排水设施等业务对象提供明确类型约束。
- Vite：启动快，适合上机 Demo 和本地开发。
- OpenLayers：成熟的 WebGIS 库，支持瓦片底图、矢量图层、点线面渲染、地图事件和空间范围计算。
- Pinia：管理业务数据、筛选条件、地图视图、图层开关、选中对象和空间查询结果。
- Naive UI：提供按钮、选择器、标签、空状态、加载态等基础 UI 能力。
- Vitest：用于 store、service 和基础组件测试。

## 功能完成情况

### 必做功能

- [x] F1. 地图初始化与基础交互
  - OpenLayers 地图初始化。
  - 默认中心为武汉。
  - 支持缩放、平移和一键回到武汉中心。
  - 支持矢量底图和卫星影像底图切换。
  - 矢量底图使用高德地图瓦片，影像底图使用 Esri World Imagery。

- [x] F2. 空间数据展示
  - 监测站点点图层。
  - 救援队伍点图层。
  - 积水/险情区域面图层。
  - 排水设施点/线图层。
  - 按状态和险情等级渲染不同颜色样式。

- [x] F3. 图层控制与分类筛选
  - 独立控制监测站点、险情区域、救援队伍、排水设施、雨量热力预留图层的显示状态。
  - 支持按险情等级、队伍类型、队伍状态、监测站状态组合筛选。
  - 图层控制、分类筛选、数据列表面板支持点击标题折叠/展开。

- [x] F4. 地图对象交互
  - 地图对象 hover 时改变鼠标并显示高亮。
  - 点击地图对象后选中、高亮，并更新详情面板。
  - 选中对象会联动地图定位。

- [x] F5. 列表与地图联动
  - 右侧数据列表展示当前筛选条件下的数据。
  - 点击列表项后地图定位到对象并更新详情。
  - 点击地图对象后列表自动滚动到对应项并高亮。
  - 列表区域滚动展示大批量数据。

- [x] F6. Mock 数据设计
  - 监测站点 36 个。
  - 积水/险情区域 14 个。
  - 救援队伍 12 支。
  - 排水设施 24 个。
  - 坐标围绕武汉市生成，字段包含 id、name、type、status、position/coordinates 等业务属性。

- [x] F7. 状态处理
  - 数据加载时显示 loading。
  - 筛选无结果时显示空状态。
  - 数据加载失败时展示错误提示和重试按钮。
  - mock service 支持模拟延迟和错误场景。

### 加分功能

- [x] B1. 空间查询与范围选择
  - 已实现“当前地图视窗范围查询”。
  - 点击空间查询按钮后统计当前视窗内的监测站点、险情区域、救援队伍和排水设施。
  - 查询范围和命中对象会在地图上高亮。
  - 尚未实现手动画框/多边形圈选。

- [ ] B2. 救援车辆轨迹回放

- [ ] B3. 热力图 / 聚合图 / 专题图
  - 预留了雨量热力图图层开关，具体热力图渲染尚未实现。

- [ ] B4. 地图绘制与编辑

- [ ] B5. 性能优化
  - 当前列表使用滚动容器承载数据；尚未接入虚拟滚动、聚合图层或 Web Worker。

- [x] B6. 测试与工程化
  - 已配置 Vitest、ESLint、Prettier。
  - 已覆盖 mock service、Pinia store 和基础 App 渲染测试。
  - 已提供 Dockerfile、docker-compose.yml 和 Nginx 静态资源服务配置。
  - 尚未提供 CI 配置。

## 目录结构

```text
src/
  __tests__/              单元测试
  assets/                 静态资源占位
  components/
    layout/               页面框架组件
    map/                  OpenLayers 地图组件
    panels/               统计、图层、筛选、列表、详情等业务面板
  composables/            组合式逻辑预留
  data/                   mock 数据
  services/               mock 接口服务
  stores/                 Pinia 状态管理
  styles/                 全局样式和 Naive UI 主题
  types/                  业务类型定义
  utils/                  标签、状态文案等工具
```

## 启动方式

安装依赖：

```sh
npm install
```

启动开发服务：

```sh
npm run dev
```

生产构建：

```sh
npm run build
```

本地预览构建产物：

```sh
npm run preview
```

## Docker 部署

项目已提供 Dockerfile 和 docker-compose.yml。Docker 镜像会先在 Node 环境中执行生产构建，再使用 Nginx 托管 dist 静态资源。

首次构建并启动：

```sh
docker compose up --build -d
```

启动后访问：

```text
http://localhost:8080
```

查看容器状态：

```sh
docker compose ps
```

查看运行日志：

```sh
docker compose logs -f
```

后续如果代码没有变化，只需启动已有镜像：

```sh
docker compose up -d
```

代码更新后重新构建并启动：

```sh
docker compose up --build -d
```

停止服务：

```sh
docker compose down
```

如需修改本机访问端口，可以调整 docker-compose.yml 中的端口映射：

```yaml
ports:
  - "8080:80"
```

例如改为 `"3000:80"` 后，可通过 `http://localhost:3000` 访问。

## 质量检查

类型检查：

```sh
npm run type-check
```

单元测试：

```sh
npm run test:unit -- --run
```

代码规范检查：

```sh
npm run lint
```

格式化：

```sh
npm run format
```

## 已知问题

- 高德地图瓦片适合 Demo 展示，正式上线前需要确认高德开放平台授权、配额和服务条款。
- OpenLayers 进入主包后生产构建会提示 chunk 超过 500 KB，后续可通过动态导入或拆分地图模块优化。
- 空间查询目前基于当前视窗范围，尚未实现用户手动画框或多边形圈选。
- 雨量热力图、轨迹回放、绘制编辑等加分功能仍未完成。
- 数据来自前端 mock，未接入真实后端接口。

## 后续改进方向

- 增加框选/多边形圈选交互。
- 增加救援车辆轨迹回放和播放速度控制。
- 基于监测站雨量数据实现热力图。
- 大数据量下引入点聚合、虚拟滚动或按需渲染。
- 增加 GitHub Actions CI。
- 根据真实城市底图和行政区划进一步优化数据分布。
