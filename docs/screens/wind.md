# 风机数字孪生

源码：`src/screens/wind/`。`template.html` 为面板结构，`styles.css` 为布局和装饰，`data.js` 为三台演示机组数据，`app.js` 负责图表和状态，`model.js` 为 Three.js 程序模型与玻璃/流光 Shader。

支持拖动环绕、滚轮缩放、部件点选、启停、线框、拆解、流光、自动环绕与冷光。聚焦模型后方向键旋转、`+/-` 缩放、`R` 复位。对话框支持 Escape 关闭和焦点返回。

## 演示数据字段与单位

`src/screens/wind/data.js` 通过 `window.WindDemoData.units` 暴露 `G1029`、`G1030`、`G1031` 三台机组的冻结数据对象，三个对象字段相同。下表字段按 `app.js` 的实际绑定列出，显示单位以 `template.html` 和弹窗文案为准：

| 字段        | 含义       | 显示单位 | 使用界面                                                    |
| ----------- | ---------- | -------- | ----------------------------------------------------------- |
| `power`     | 功率       | `(KW)`   | 左侧「功率 Power」卡片 `#metric-power`                      |
| `speed`     | 风速       | `(m/s)`  | 左侧「风速 Speed」卡片 `#metric-speed`                      |
| `direction` | 风向       | `(度)`   | 左侧「风向 Direction」卡片 `#metric-direction`              |
| `temp`      | 环境温度   | `(℃)`    | 左侧「环境温度 Temperature」卡片 `#metric-temperature`      |
| `day`       | 本日发电量 | 万kWh    | 右上「风机发电量」本日表盘 `#energy-day` 及点击后的详情弹窗 |
| `month`     | 本月发电量 | 万kWh    | 右上「风机发电量」本月表盘 `#energy-month` 及详情弹窗       |
| `year`      | 本年发电量 | 万kWh    | 右上「风机发电量」本年表盘 `#energy-year` 及详情弹窗        |
| `active`    | 有功功率   | kW       | 右下「主要发电运行参数」`#active-power`                     |
| `load`      | 负荷率     | %        | 右下「主要发电运行参数」`#load-rate`                        |
| `rpm`       | 发电机转速 | rpm      | 右下「主要发电运行参数」`#rpm`                              |

这些数值是确定性的演示夹具，仅用于展示界面与模拟联动，不是工程规格、真实设备读数或电网/风机接口数据；替换 `data.js` 时应保持机组键和字段名一致。左侧四个指标与详情弹窗中的数字在 `app.js` 内另有硬编码文案（如 1563 kW、5.6 m/s），不会随 `units` 自动更新；页面仍明确标注数据为模拟。

### 机组切换与更新路径

`#unit-select` 的 `change` 事件把 `state.unit` 设为所选机组并调用 `updateUnit()`。`updateUnit()` 读取 `units[state.unit]`，更新机组名 `#unit-name`、`#model-state`、`power`/`speed`/`direction`/`temperature` 四个指标（`temp` 对应 `#metric-temperature`，暂停时 `power` 显示 0）、`day`/`month`/`year` 三个发电量、`active`/`load`/`rpm`（暂停时 `rpm` 显示 0），随后调用 `WindTwin.selectUnit(state.unit)` 并重绘图表 `drawChart()`。`drawChart()` 中的分时曲线来自 `app.js` 内的固定演示数组，只按机组乘以 1.07（`G1030`）或 0.92（`G1031`）的演示系数，不在 `data.js` 中。`#wind-running` 暂停/恢复时会把 `#metric-power` 和 `#rpm` 在 0 与当前机组值之间切换。

功率字段表示瞬时功率（`power`、`active`，显示为 kW 量级），发电量字段表示一段时间内累计电量（`day`/`month`/`year`，显示为万kWh，1 万kWh = 10 MWh）；两者不能直接互换，需结合时间才能换算。`load` 是百分比，`rpm` 是转速。

### 待确认的单位问题

`power` 当前夹具值为 7.5–9.2，但模板在卡片上标注单位 `(KW)`；同一页面的 `active` 为 1563 kW、装机容量为 10 MW。若 `power` 本意是 MW 量级，则 `(KW)` 标签有误；若确实为 kW，则数值与同页其他功率读数相差三个数量级。按要求这里只记录该不一致，不修改演示夹具、模板或显示行为；`active`/`power` 的最终单位口径由维护者确认。

渲染细节与性能记录见 [架构](../architecture.md)、[性能](../performance.md)。所有数值和操作为模拟；不是生产控制系统。机组隐藏结构按示意构建，使用项目自己的 VIZLAB 品牌。
