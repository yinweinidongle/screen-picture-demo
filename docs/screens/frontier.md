# 科学前沿 · 第 43 至 54 屏

[进入展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=frontier) · [离线合集](https://yinweinidongle.github.io/screen-picture-demo/frontier-offline.zip) · [English](frontier.en.md) · [项目首页](../../README.md)

[![桌面版十二个场景的实际画面](../media/frontier/overview.webp)](../media/frontier/overview.webp)

初次体验可以先看「星痕」。选「凌星」，在光变曲线上拖到行星经过恒星中央的时刻。再拖动红外光谱的选线，观察 4.30 μm 附近的深度变化。最后选「大气」，用滚轮拉近行星边缘。

## 操作

- 选择展厅卡片的「实时预览」可以在原处启动一屏。打开另一张卡片时，上一屏会释放。点「进入大屏」打开独立页面，左上角的标志可以返回这个合集。
- 拖动模型旋转，滚轮或双指捏合缩放，双击或按 `R` 复位当前镜头。`1` 至 `5` 选择机位，左右方向键依次切换，`Home` 回到首个机位。部分镜头有限位。
- 点播放键或在画布获得焦点时按空格暂停与继续。巡航会依次访问五个机位。`H` 切换沉浸模式。`Esc` 依次用于收起侧栏、退出沉浸或回到首个机位。操作输入框时保留其原生按键。
- 手机上从标题下方打开两侧面板。关上面板后，关键控制仍留在场景边缘。查看 [390 × 844 竖屏](../media/frontier/portrait.webp) 和 [844 × 390 横屏](../media/frontier/landscape.webp)。
- 开启系统「减少动态效果」后，页面初始暂停，选机位时直接切换。没有 WebGL 2 时，导航改用横竖两套静态机位图。部分读数仍能操作，模型、转动和跟拍需要 WebGL 2。

## 每屏试一次

| 序号 | 场景                                                                                              | 推荐操作                                                           | 模型与实录                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 43   | [冰迹 · 冰下中微子天文台](https://yinweinidongle.github.io/screen-picture-demo/ice-array.html)    | 选择贯穿、级联或双簇事件，沿光子到达时间轴回放，潜入单个光学模块。 | [`events.js`](../../src/screens/ice-array/events.js) · [三维](../../src/screens/ice-array/scene.js) · [动图](../media/frontier/ice-array-demo.webp)                   |
| 44   | [叠境 · 魔角双层石墨烯](https://yinweinidongle.github.io/screen-picture-demo/moire.html)          | 拖动转角表盘，比较 1.10° 和 3.60° 下的超晶胞，放大看碳键。         | [`lattice.js`](../../src/screens/moire/lattice.js) · [三维](../../src/screens/moire/scene.js) · [动图](../media/frontier/moire-demo.webp)                             |
| 45   | [星痕 · 系外行星大气光谱](https://yinweinidongle.github.io/screen-picture-demo/transit.html)      | 拖动行星掠过恒星，在红外光谱上选取 4.30 μm，观察吸收深度。         | [`spectrum.js`](../../src/screens/transit/spectrum.js) · [三维](../../src/screens/transit/scene.js) · [动图](../media/frontier/transit-demo.webp)                     |
| 46   | [脉络 · 果蝇全脑连接组](https://yinweinidongle.github.io/screen-picture-demo/connectome.html)     | 从左视叶出发，逐跳点亮神经纤维，切到中央复合体重新追踪。           | [`network.js`](../../src/screens/connectome/network.js) · [三维](../../src/screens/connectome/scene.js) · [动图](../media/frontier/connectome-demo.webp)              |
| 47   | [光瞬 · 阿秒电子动力学](https://yinweinidongle.github.io/screen-picture-demo/attosecond.html)     | 扫描两束脉冲的延迟，在靶区对照电子波包与时频图。                   | [`wave.js`](../../src/screens/attosecond/wave.js) · [三维](../../src/screens/attosecond/scene.js) · [动图](../media/frontier/attosecond-demo.webp)                    |
| 48   | [逐日 · 塔式光热与熔盐储能](https://yinweinidongle.github.io/screen-picture-demo/heliostat.html)  | 飞越定日镜场，把时间推到日落后，观察双罐储热如何支持供电。         | [`dispatch.js`](../../src/screens/heliostat/dispatch.js) · [三维](../../src/screens/heliostat/scene.js) · [动图](../media/frontier/heliostat-demo.webp)               |
| 49   | [氢源 · 绿氢电解槽](https://yinweinidongle.github.io/screen-picture-demo/electrolyzer.html)       | 合拢或展开九层电解槽，分别观察膜内迁移与两侧产气。                 | [`cell.js`](../../src/screens/electrolyzer/cell.js) · [三维](../../src/screens/electrolyzer/scene.js) · [动图](../media/frontier/electrolyzer-demo.webp)              |
| 50   | [岩封 · 二氧化碳地质封存](https://yinweinidongle.github.io/screen-picture-demo/carbon-vault.html) | 拉开地层，在四十年时间轴上对比盖层下的羽流与三口监测井。           | [`strata.js`](../../src/screens/carbon-vault/strata.js) · [三维](../../src/screens/carbon-vault/scene.js) · [动图](../media/frontier/carbon-vault-demo.webp)          |
| 51   | [馏程 · 原油分馏塔](https://yinweinidongle.github.io/screen-picture-demo/refinery.html)           | 切换原油类型，点选环图中的馏分，让镜头沿塔盘升降。                 | [`column.js`](../../src/screens/refinery/column.js) · [三维](../../src/screens/refinery/scene.js) · [动图](../media/frontier/refinery-demo.webp)                      |
| 52   | [离子旅程 · 锂电池内部](https://yinweinidongle.github.io/screen-picture-demo/ion-cell.html)       | 展开卷芯并切换充放电，在电极和外电路之间跟随粒子移动。             | [`charge.js`](../../src/screens/ion-cell/charge.js) · [三维](../../src/screens/ion-cell/scene.js) · [动图](../media/frontier/ion-cell-demo.webp)                      |
| 53   | [智研 · 自主研究系统](https://yinweinidongle.github.io/screen-picture-demo/research-engine.html)  | 在轻量化和散热之间取舍，重跑七套方案的评分并排对照结构。           | [`design.js`](../../src/screens/research-engine/design.js) · [三维](../../src/screens/research-engine/scene.js) · [动图](../media/frontier/research-engine-demo.webp) |
| 54   | [云阶 · 立体超级城市](https://yinweinidongle.github.io/screen-picture-demo/sky-city.html)         | 从地铁站抵达空中连廊，跟随飞行舱穿楼，再比较三个枢纽的客流。       | [`flow.js`](../../src/screens/sky-city/flow.js) · [三维](../../src/screens/sky-city/scene.js) · [动图](../media/frontier/sky-city-demo.webp)                          |

## 模型怎样解读

所有读数来自浏览器中的演示模型。图表、着色器和几何可响应同一组参数。画面中的尺寸、颜色和时间经过调整，以便看清微观迁移和长周期变化。请勿把这些值用作科研观测、工程选型或生产控制依据。

### 前沿科学

1. **冰迹**按 [IceCube 的阵列规模](https://icecube.wisc.edu/science/icecube/)布置 86 串、共 5,160 个光学模块。模块坐标与事件由程序生成。颜色表示触发先后，柱图按 64 个时间窗累加模拟光电子数。参阅 [IceCube 事件说明](https://masterclass.icecube.wisc.edu/en/icecube-and-neutrinos/detecting-neutrinos/)。
2. **叠境**使用 `L = 0.246 nm / (2 sin(θ/2))` 表示理想双层晶格的几何周期。转角影响周期，调大层间距只为辨认两层。此处没有计算电子能带或超导性质。参阅 [小转角双层石墨烯研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC5380064/)。
3. **星痕**参考 [NASA 的 WASP-39 b 透射光谱说明](https://science.nasa.gov/asset/webb/exoplanet-wasp-39-b-nirspec-transmission-spectrum/)标出约 4.3 μm 的二氧化碳吸收特征。页面按两圆重叠面积、近似临边昏暗和合成谱带计算光变，往返播放同一次凌星。谱线与云雾参数均为示意。
4. **脉络**以 [成年果蝇神经连接图研究](https://pubmed.ncbi.nlm.nih.gov/pubmed/39358518/)为背景。演示图有 12 个节点、21 条无向边，用广度优先搜索计算最少跳数。亮线表达示例邻接关系，不代表测量得到的神经元、突触方向或传播时间。
5. **光瞬**用高斯脉冲包络展示延迟和半高全宽，波包、探测粒子和伪彩色图为合成示意。参阅 [2023 年诺贝尔物理学奖的阿秒脉冲介绍](https://www.nobelprize.org/uploads/2023/11/popular-physicsprize2023-1.pdf)。

### 能源化工

1. **逐日**用 9,426 面程序化定日镜和冷热双罐表示集热、充热和放热。模拟日从 06:00 到 23:00，每五分钟结算一次热量，时段内插值罐内储热量。可对比正午和入夜的直射辐照度与发电功率。参阅 [美国能源部双罐储热概述](https://www.energy.gov/cmei/systems/thermal-storage-system-concentrating-solar-thermal-power-basics)。
2. **氢源**展示九层结构与质子迁移。相对电流控制演示粒子数，氢气与氧气按理想计量比 2∶1 显示。分子数量、板件厚度和气泡尺寸都经过缩放。参阅 [美国能源部 PEM 电解介绍](https://www.energy.gov/cmei/fuels/hydrogen-production-electrolysis)。
3. **岩封**用随年份变化的参数化羽流展示盖层和储层的空间关系。三口井在各自坐标对同一分布取样。拉开地层只改变显示间距。没有地震资料或场址预测。参阅 [NETL 地质封存说明](https://netl.doe.gov/carbon-management/carbon-storage/faqs/permanence-safety)。
4. **馏程**参考 [美国能源信息署的蒸馏分离说明](https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-the-refining-process.php)，塔顶至塔底排列六组馏分。三种原料各有一组总计 100% 的示例比例，颜色仅标示相对温度和位置。没有求解汽液平衡。
5. **离子旅程**在正负极间分配总计 240 个示意粒子。充放电切换时改变迁移方向，达到端点后停止迁移。曲线为合成电压，电芯拆解与粒子场使用不同尺度。参阅 [美国能源部电池原理介绍](https://www.energy.gov/science/doe-explainsbatteries)。

### 智研与云阶

- **智研**是多角色协作选型的交互演示。七个候选共用底座，翅片从 4 片增到 16 片。先将质量和模拟峰温归一化为轻量分、散热分，再按 `100 × ((1 − w) × 轻量分 + w × 散热分)` 排序，`w` 是 0 到 1 的散热权重。同分时选择较轻的结构。切到「对照」能同时看当前与建议方案。热场与风道为着色示意，全程本地计算，无外部智能体或流体求解器。
- **云阶**有三个虚构枢纽和四层交通。小时流量由分层需求曲线合成，当前总数等于四层之和，增量与上一小时比较。可拖动堆叠图改变时间，切换「低空」观察跟随机位。客流数字与场景交通均为演示，画面中的一辆车不对应固定人数。

## 本地复现

在项目根目录完成 [环境准备](../../README.md#本地开发)，运行 `npm run dev` 后访问 `http://127.0.0.1:5173/home.html?filter=frontier`。运行 `npm run export:frontier` 会生成 `dist/frontier-offline.zip`。完整解压后打开 `home.html`，也可直接双击任意场景 HTML。

各场景的 `app.js` 负责操作和仪表，`scene.js` 创建 Three.js 场景和 Shader。共用的 [界面与镜头](../../src/shared/frontier/station.js)、[场景工具](../../src/shared/frontier/world.js) 和 [渲染循环](../../src/shared/voyage/stage.js) 负责切换、输入、渲染预算与清理。封面、横竖版和演示动图的生成步骤见 [素材说明](../assets.md#frontier)。另见 [测量记录](../performance.md#frontier) 与 [授权说明](../licensing/frontier-assets.txt)。
