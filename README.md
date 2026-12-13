# VIZ / LAB · 可视化大屏展厅

[![CI](https://github.com/yinweinidongle/screen-picture-demo/actions/workflows/ci.yml/badge.svg)](https://github.com/yinweinidongle/screen-picture-demo/actions/workflows/ci.yml) [![Code: MIT](https://img.shields.io/badge/code-MIT-8bd5ca)](LICENSE)

**[打开 Home 展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html)** · [English](docs/README.en.md) · [参与贡献](CONTRIBUTING.md) · [路线图](ROADMAP.md)

66 个交互大屏共用一个展厅。选一张卡片，点「实时预览」就能原位操作。想仔细看模型，可以点「进入大屏」。数据均为本地模拟。

[维度 · 12 个新场景](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=dimensions) · [操作指南与演示](docs/screens/dimensions.md) · [手机竖屏](docs/media/dimensions/portrait.webp) · [手机横屏](docs/media/dimensions/landscape.webp) · [离线合集](https://yinweinidongle.github.io/screen-picture-demo/dimensions-offline.zip)

[![维度系列十二个大屏](docs/media/dimensions/overview.webp)](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=dimensions)

[科学前沿 · 12 个场景](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=frontier) · [操作指南与演示](docs/screens/frontier.md) · [手机竖屏](docs/media/frontier/portrait.webp) · [手机横屏](docs/media/frontier/landscape.webp) · [离线合集](https://yinweinidongle.github.io/screen-picture-demo/frontier-offline.zip)

[![从冰下阵列到立体城市，十二个科学与工程现场](docs/media/frontier/overview.webp)](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=frontier)

[棱镜实验室 · 12 个场景](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=prism) · [操作指南与演示 GIF](docs/screens/prism.md) · [手机竖屏](docs/media/prism/portrait.webp) · [手机横屏](docs/media/prism/landscape.webp)

[![棱镜实验室的十二个三维场景](docs/media/prism/overview.webp)](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=prism)

[全景巡航 · 12 个场景](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=voyage) · [操作指南与演示 GIF](docs/screens/voyage.md)

[![全景巡航的十二个三维场景](docs/media/voyage/overview.webp)](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=voyage)

<details>
<summary>查看完整展厅</summary>

[![66 个大屏的展厅总览](docs/media/home-preview.png)](https://yinweinidongle.github.io/screen-picture-demo/home.html)

</details>

<details>
<summary>手机首页预览</summary>
<br>
<img src="docs/media/home-mobile-preview.png" alt="手机端单列卡片" width="320">
</details>

## 体验 66 个大屏

| 场景                      | 核心交互                                                           | 在线体验                                                                                          |
| ------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 智慧风电                  | 透明机舱、部件点选、启停、环绕、线框、爆炸拆解与发电流光           | [wind.html](https://yinweinidongle.github.io/screen-picture-demo/wind.html)                       |
| 智慧工厂                  | 真实三维厂区、建筑点选、日夜扫光、极细发光网格与菲涅耳光           | [factory.html](https://yinweinidongle.github.io/screen-picture-demo/factory.html)                 |
| 全国人口                  | 拖动地球、人口迁徙、分布模式、省级数据与图表交互                   | [population.html](https://yinweinidongle.github.io/screen-picture-demo/population.html)           |
| AI 智能巡检               | 地图厚度与辉光、省份悬停、车辆详情、轨迹回放与事件筛选             | [inspection.html](https://yinweinidongle.github.io/screen-picture-demo/inspection.html)           |
| 禾境 · 智慧农业           | 温室与农田、模拟灌溉、作物监测、区域指标与农事确认                 | [agriculture.html](https://yinweinidongle.github.io/screen-picture-demo/agriculture.html)         |
| NEXUS · 智慧工业          | 机械臂车间、班次计划、设备效率、工单与维护提醒                     | [industry.html](https://yinweinidongle.github.io/screen-picture-demo/industry.html)               |
| 星屿 · 智慧园区           | 楼宇空间、绿色能源、安防态势、事件确认与对象详情                   | [park.html](https://yinweinidongle.github.io/screen-picture-demo/park.html)                       |
| 全球链路监测              | 地球昼夜切换、跨洲飞线拖尾、地面站聚焦与吞吐趋势                   | [earth-link.html](https://yinweinidongle.github.io/screen-picture-demo/earth-link.html)           |
| 超跑风洞实验室            | 分层车漆与动漫涂装、风洞绕流、时空隧道、雷达与渐变规划路线         | [aero-lab.html](https://yinweinidongle.github.io/screen-picture-demo/aero-lab.html)               |
| 榕城 · 智慧市政           | 三维感知树、六城区联动、逐时工单流量与现场处置记录                 | [civic-pulse.html](https://yinweinidongle.github.io/screen-picture-demo/civic-pulse.html)         |
| 衡水 · 蔬菜产业           | 番茄果序显影、生育阶段、水肥与出入库监测                           | [verdant-lab.html](https://yinweinidongle.github.io/screen-picture-demo/verdant-lab.html)         |
| 衡水 · 辣椒产业           | 旋转线框辣椒、切换地块、调节水肥开关和查看气象读数                 | [chili-monitor.html](https://yinweinidongle.github.io/screen-picture-demo/chili-monitor.html)     |
| 望舒站 · 夜行             | 四段运镜、速度与制动图、站台位置、扫描相位与自由观察               | [wangshu-station.html](https://yinweinidongle.github.io/screen-picture-demo/wangshu-station.html) |
| 智能制造 · 总装车间       | 七机位巡航、六轴机械臂、滑橇位移和漆膜覆盖                         | [assembly-hall.html](https://yinweinidongle.github.io/screen-picture-demo/assembly-hall.html)     |
| 澜川 · 智能水利枢纽       | 水库巡检、分孔闸门调度、水雨情趋势与坝体监测                       | [hydro-works.html](https://yinweinidongle.github.io/screen-picture-demo/hydro-works.html)         |
| 曦巡 · 光伏无人机巡检     | 跟随无人机观察扫描光锥、逐板热像与热斑回放                         | [solar-patrol.html](https://yinweinidongle.github.io/screen-picture-demo/solar-patrol.html)       |
| 猎鹰九号 · 发射与回收     | 追踪升空与分离、箭载视角看海上回收、按阶段回放一级飞行数据         | [falcon-flight.html](https://yinweinidongle.github.io/screen-picture-demo/falcon-flight.html)     |
| 云序中心 · 智慧楼宇       | 旋转园区全景、下钻楼层和房间、查看四路模拟监控、喷灌和环路车流     | [lumina.html](https://yinweinidongle.github.io/screen-picture-demo/lumina.html)                   |
| 潮汐港 · 无人码头调度中心 | 沿岸桥、无人车和场桥追踪海运货箱，巡看昼夜泊位与堆场占用           | [tideport.html](https://yinweinidongle.github.io/screen-picture-demo/tideport.html)               |
| 澈算 · AI 智算中心        | 穿行液冷机房，从服务器下钻到芯片，调节算力负载和冷却流量           | [flux-core.html](https://yinweinidongle.github.io/screen-picture-demo/flux-core.html)             |
| 深澜 · 深海科考           | 从海面潜向热液喷口，切换探照灯、声呐与潜器观察视角                 | [blue-abyss.html](https://yinweinidongle.github.io/screen-picture-demo/blue-abyss.html)           |
| 凌空 · 国际机场           | 沿跑道跟拍客机起降，切换塔台与机坪机位，查看航站楼和地面服务       | [skyport.html](https://yinweinidongle.github.io/screen-picture-demo/skyport.html)                 |
| 岩脉 · 智慧矿山           | 剖开山体和矿层，跟随矿车穿过巷道，查看通风和围岩应力               | [strata.html](https://yinweinidongle.github.io/screen-picture-demo/strata.html)                   |
| 风眼 · 全球气象观测       | 从地球进入台风眼，回看云墙与螺旋雨带随时间的演变                   | [cyclone.html](https://yinweinidongle.github.io/screen-picture-demo/cyclone.html)                 |
| 微光 · 晶圆制造           | 跟踪晶圆从机械臂交接到曝光与检测，放大观察单个晶粒                 | [wafer-fab.html](https://yinweinidongle.github.io/screen-picture-demo/wafer-fab.html)             |
| 星穹 · 轨道空间站         | 环绕轨道实验舱，观察太阳翼、飞船交会和舱内科学载荷                 | [orbital-lab.html](https://yinweinidongle.github.io/screen-picture-demo/orbital-lab.html)         |
| 城脉 · 地下管网           | 逐层透视街区下方的管网，沿水流定位支路和地下设施                   | [subterra.html](https://yinweinidongle.github.io/screen-picture-demo/subterra.html)               |
| 岚海 · 海上风电场         | 跟随海上风场观察风机阵列、海缆和升压站，调节来流方向               | [wind-shelf.html](https://yinweinidongle.github.io/screen-picture-demo/wind-shelf.html)           |
| 纵横 · 立体物流中心       | 跟随订单穿行立体货架，观察穿梭车、堆垛机和分拣线交接               | [cargo-grid.html](https://yinweinidongle.github.io/screen-picture-demo/cargo-grid.html)           |
| 曜环 · 智慧体育场         | 控制场馆屋盖与灯光，查看座席热区、看台分区和散场人流               | [stadium.html](https://yinweinidongle.github.io/screen-picture-demo/stadium.html)                 |
| 心源 · 数字心脏           | 放慢一次心跳，剖开心室追踪循环路径，随红细胞穿行微观血流。         | [pulse.html](https://yinweinidongle.github.io/screen-picture-demo/pulse.html)                     |
| 熔境 · 火山观测站         | 沿熔岩河上溯火山口，切换热像与山体剖面，回看一次喷发。             | [caldera.html](https://yinweinidongle.github.io/screen-picture-demo/caldera.html)                 |
| 奇点 · 黑洞引力实验室     | 转动观察轨道，看吸积盘怎样绕过暗影，追踪被弯折的光线。             | [singularity.html](https://yinweinidongle.github.io/screen-picture-demo/singularity.html)         |
| 极境 · 冰川科考           | 从极光下的冰架潜入水下，重放冰缘崩解，测量冰厚变化。               | [floe.html](https://yinweinidongle.github.io/screen-picture-demo/floe.html)                       |
| 回响 · 音乐厅声学实验室   | 选择座席，试听自己的音乐，比较不同吸声材料下的回声与频谱。         | [resonance.html](https://yinweinidongle.github.io/screen-picture-demo/resonance.html)             |
| 折光 · 光学镜头实验室     | 分解镜筒和光圈叶片，追踪透镜折射，观察焦点和散景的改变。           | [optica.html](https://yinweinidongle.github.io/screen-picture-demo/optica.html)                   |
| 凌峰 · 高山滑雪竞技       | 贴着雪面冲过旗门，切换第一视角，逐段比较两次滑行的线路和用时。     | [descent.html](https://yinweinidongle.github.io/screen-picture-demo/descent.html)                 |
| 弦桥 · 跨海大桥           | 沿桥面穿越海峡，调节风和车流，查看主缆受力和桥跨振型。             | [span.html](https://yinweinidongle.github.io/screen-picture-demo/span.html)                       |
| 遗珍 · 数字文物修复       | 在展柜灯下旋转器物，分离与拼合残片，近看釉面开片和修复痕迹。       | [relic.html](https://yinweinidongle.github.io/screen-picture-demo/relic.html)                     |
| 森息 · 森林生态           | 从林冠降到溪水边，调节季节、时刻和风力，观察林下光照与生境。       | [canopy.html](https://yinweinidongle.github.io/screen-picture-demo/canopy.html)                   |
| 经纬 · 数字织物实验室     | 捏起一角面料，改变风力与悬挂条件，从光泽褶皱放大到经纬组织。       | [selvedge.html](https://yinweinidongle.github.io/screen-picture-demo/selvedge.html)               |
| 潮涌 · 订单簿数据艺术     | 在跳动的深度曲面间慢放逐笔成交，追踪限价委托与买卖队列。           | [orderflow.html](https://yinweinidongle.github.io/screen-picture-demo/orderflow.html)             |
| 冰迹 · 冰下中微子天文台   | 选择贯穿、级联或双簇事件，沿光子到达时间轴回放，潜入单个光学模块。 | [ice-array.html](https://yinweinidongle.github.io/screen-picture-demo/ice-array.html)             |
| 叠境 · 魔角双层石墨烯     | 拖动转角表盘，比较 1.10° 和 3.60° 下的超晶胞，放大看碳键。         | [moire.html](https://yinweinidongle.github.io/screen-picture-demo/moire.html)                     |
| 星痕 · 系外行星大气光谱   | 拖动行星掠过恒星，在红外光谱上选取 4.30 μm，观察吸收深度。         | [transit.html](https://yinweinidongle.github.io/screen-picture-demo/transit.html)                 |
| 脉络 · 果蝇全脑连接组     | 从左视叶出发，逐跳点亮神经纤维，切到中央复合体重新追踪。           | [connectome.html](https://yinweinidongle.github.io/screen-picture-demo/connectome.html)           |
| 光瞬 · 阿秒电子动力学     | 扫描两束脉冲的延迟，在靶区对照电子波包与时频图。                   | [attosecond.html](https://yinweinidongle.github.io/screen-picture-demo/attosecond.html)           |
| 逐日 · 塔式光热与熔盐储能 | 飞越定日镜场，把时间推到日落后，观察双罐储热如何支持供电。         | [heliostat.html](https://yinweinidongle.github.io/screen-picture-demo/heliostat.html)             |
| 氢源 · 绿氢电解槽         | 合拢或展开九层电解槽，分别观察膜内迁移与两侧产气。                 | [electrolyzer.html](https://yinweinidongle.github.io/screen-picture-demo/electrolyzer.html)       |
| 岩封 · 二氧化碳地质封存   | 拉开地层，在四十年时间轴上对比盖层下的羽流与三口监测井。           | [carbon-vault.html](https://yinweinidongle.github.io/screen-picture-demo/carbon-vault.html)       |
| 馏程 · 原油分馏塔         | 切换原油类型，点选环图中的馏分，让镜头沿塔盘升降。                 | [refinery.html](https://yinweinidongle.github.io/screen-picture-demo/refinery.html)               |
| 离子旅程 · 锂电池内部     | 展开卷芯并切换充放电，在电极和外电路之间跟随粒子移动。             | [ion-cell.html](https://yinweinidongle.github.io/screen-picture-demo/ion-cell.html)               |
| 智研 · 自主研究系统       | 在轻量化和散热之间取舍，重跑七套方案的评分并排对照结构。           | [research-engine.html](https://yinweinidongle.github.io/screen-picture-demo/research-engine.html) |
| 云阶 · 立体超级城市       | 从地铁站抵达空中连廊，跟随飞行舱穿楼，再比较三个枢纽的客流。       | [sky-city.html](https://yinweinidongle.github.io/screen-picture-demo/sky-city.html)               |
| 时序 · 机械腕表           | 透过镂空表盘观察摆轮与齿轮联动，沿表壳轴线逐层拆解机芯。           | [calibre.html](https://yinweinidongle.github.io/screen-picture-demo/calibre.html)                 |
| 千羽 · 无人机光影秀       | 沿着水岸看万架无人机变换队形，拖动节目进度，追随其中一盏灯。       | [drone-ballet.html](https://yinweinidongle.github.io/screen-picture-demo/drone-ballet.html)       |
| 潜境 · 水下溶洞           | 穿过水下石笋和天光，切换测绘视图查看弯曲的洞穴与深度。             | [cenote.html](https://yinweinidongle.github.io/screen-picture-demo/cenote.html)                   |
| 透界 · 工业 CT            | 从射线体绘制进入铸件，联动三张正交切片，沿任意方向剖开孔隙。       | [tomogram.html](https://yinweinidongle.github.io/screen-picture-demo/tomogram.html)               |
| 万羽 · 鸟群行为           | 在湖畔落日下调整鸟群的聚合、间距和朝向，切入群中追踪邻居。         | [murmuration.html](https://yinweinidongle.github.io/screen-picture-demo/murmuration.html)         |
| 幻构 · 空间错视美术馆     | 走入悬挂装置之间，改变观察角度，让散落的碎片重组成图形。           | [anamorph.html](https://yinweinidongle.github.io/screen-picture-demo/anamorph.html)               |
| 瞬身 · 运动捕捉           | 慢放一次空中翻腾，叠加不同时间的动作，观察重心与关节角度。         | [kinetic.html](https://yinweinidongle.github.io/screen-picture-demo/kinetic.html)                 |
| 重现 · 多视角三维重建     | 从环绕取景到特征交会，切换点云、高斯光斑和表面网格。               | [photogram.html](https://yinweinidongle.github.io/screen-picture-demo/photogram.html)             |
| 折界 · 可展开结构         | 移动折叠角度，查看折痕、单元与收纳包络，比较不同折板。             | [crease.html](https://yinweinidongle.github.io/screen-picture-demo/crease.html)                   |
| 榫境 · 木构斗拱           | 从出檐下看木构如何咬合，逐层起落斗与拱，追踪荷载传递。             | [dougong.html](https://yinweinidongle.github.io/screen-picture-demo/dougong.html)                 |
| 星移 · 星空时空漫游       | 从地球出发，侧看星座的深度，调节年代观察星点移动。                 | [parallax.html](https://yinweinidongle.github.io/screen-picture-demo/parallax.html)               |
| 四维 · 高维投影实验室     | 转动第四维，观察超立方体的投影和截面，切换曲面研究空间关系。       | [hyperspace.html](https://yinweinidongle.github.io/screen-picture-demo/hyperspace.html)           |

### 01 / 智慧风电

[![风电实录：机舱拆解、线框、流光与环绕](docs/media/wind-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/wind.html)

### 02 / 智慧工厂

[![工厂实录：从左向右的日夜扫光与夜景网格](docs/media/factory-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/factory.html)

[下载厂区 GLB](https://yinweinidongle.github.io/screen-picture-demo/factory-campus.glb) · [厂区实现说明](docs/screens/factory.md)

### 03 / 全国人口

[![人口实录：连续拖动旋转地球](docs/media/population-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/population.html)

### 04 / AI 智能巡检

[![巡检实录：悬停省份并查看地图提示](docs/media/inspection-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/inspection.html)

### 05—07 / 农业 · 工业 · 园区

三套新增案例来自所有者的 [big-screen-astra](https://github.com/yinweinidongle/big-screen-astra)，经授权适配程序化模型，并重新设计布局、排版和交互。支持主题与指标联动、对象详情、仿真控制、CSV 导出、响应式布局和轻量场景回退。[实现与来源说明](docs/astra-cases.md)

[![禾境：智慧农业与精准灌溉](assets/previews/agriculture.webp)](https://yinweinidongle.github.io/screen-picture-demo/agriculture.html)

[![NEXUS：智慧工业与自动化车间](assets/previews/industry.webp)](https://yinweinidongle.github.io/screen-picture-demo/industry.html)

[![星屿：智慧园区与零碳能源](assets/previews/park.webp)](https://yinweinidongle.github.io/screen-picture-demo/park.html)

### 08 / 全球链路监测

点选地面站，沿铜色飞线追踪与它相连的站点。切到夜间，可以同时看到城市灯光和沿航线渐隐的信号拖尾。右侧显示所选站点的模拟吞吐和往返延迟。[渲染与交互说明](docs/screens/earth-link.md)

[![全球链路监测，中央地球与八条跨洲链路](assets/previews/earth-link.webp)](https://yinweinidongle.github.io/screen-picture-demo/earth-link.html)

### 09 / 超跑风洞实验室

在兰博基尼 Aventador 上切换金属车漆和动漫贴花。启动风洞，银白细线沿风挡爬上车顶，倒影掠过车漆。进入时空隧道后可拖动绕车观察彩色光束。自动驾驶提供前方慢车、密集车流和混合车流三种路况。青色雷达短线一波波向四周飞出，每波前亮后淡，遇到车辆或护栏就缩短、消失。路面上的蓝紫色带显示车辆即将执行的路线。[操作与渲染说明](docs/screens/aero-lab.md)

[![超跑风洞实验室实录，展示换漆、贴体风线、隧道环绕，以及成波飞出的雷达短线和车辆的变道、跟车](docs/media/aero-lab-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/aero-lab.html)

### 10 / 榕城 · 智慧市政运行中枢

在滨江夜景中旋转三维感知树，观察信号从根部抵达四类市政服务的枝尖。选择辖区、领域或趋势时段时，对应面板的金属边框会亮起一道青色飞线。现场工单可查看承办班组与处置记录。数据使用六城区模拟快照。[操作、素材与数据口径](docs/screens/civic-pulse.md)

[![实录展示榕城感知树的流光、辖区切换、照明分支与工单记录](docs/media/civic-pulse-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/civic-pulse.html)

### 11 / 衡水 · 蔬菜产业大数据平台

旋转三维番茄，从冰青色叶脉与果实经纬网切到温室自然光。选择生育阶段或温室，查看环境读数、灌溉与出入库记录。三枚液面球显示恒温库、普通库和冷藏库在当前仓储网络中的占比。演示数据和巡检快照均随页面提供。[操作与素材说明](docs/screens/verdant-lab.md)

[![番茄植株显影、温室筛选与水肥控制实录](docs/media/verdant-lab-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/verdant-lab.html)

### 12 / 衡水辣椒产业

拖动辣椒植株，可以看到果肩的高光、叶片背光时的细脉，以及一颗转红的成熟果。选择企业和地块可查看模拟水肥状态与环境读数。[操作与素材说明](docs/screens/chili-monitor.md)

[![辣椒产业大屏实际画面](assets/previews/chili-monitor.webp)](https://yinweinidongle.github.io/screen-picture-demo/chili-monitor.html)

### 13 / 望舒站 · 夜行进站观测

WS 700 驶入 02 站台时，车速曲线与剩余距离随列车同步变化。在左侧速度曲线上拖到第 9 秒可以看见青色扫描掠过车头，切到自由观察可绕车查看实体与投影的交界。[镜头与操作说明](docs/screens/wangshu-station.md)

[![望舒站实时三维画面，半透明列车仪表叠在夜间站台上](assets/previews/wangshu-station.webp)](https://yinweinidongle.github.io/screen-picture-demo/wangshu-station.html)

### 14 / 智能制造 · 总装车间

切到漆面喷涂机位，拖动主线节拍，能看到金属漆依次覆盖车顶、侧围和门槛。暂停后换到合装机位，可以对照同一时刻的底盘举升高度和机械臂六轴角度。下面的 15.5 秒实录加速展示了喷涂、装门和举升过程。[操作与数据说明](docs/screens/assembly-hall.md) · [查看原尺寸 GIF](docs/media/assembly-hall-demo.gif)

[![总装车间实录，依次展示整车、焊装、喷涂、车门装配与底盘举升](docs/media/assembly-hall-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/assembly-hall.html)

### 15 / 澜川 · 智能水利枢纽

从实时三维全景开启六站自动巡检，可以绕行坝体、库区、泄洪闸、启闭机、消力池和厂房。拖动目标开度观察启闭机逐步起落、泄流和水位响应，随时停止巡检并转为自由观察。[泄洪与消能实录](docs/media/hydro-spillway.webp) · [操作与数据说明](docs/screens/hydro-works.md)

[![澜川水利枢纽大屏，展示山谷水库、坝体及水情仪表](assets/previews/hydro-works.webp)](https://yinweinidongle.github.io/screen-picture-demo/hydro-works.html)

### 16 / 曦巡 · 光伏无人机巡检

巡检机在约 **8.4 米**的高度沿六排光伏组件飞行。顶部面板标出当前航段，跟随机位可以看到淡蓝色光罩里的光圈下降、触及玻璃，并在扫过的位置留下热像。[打开巡检大屏](https://yinweinidongle.github.io/screen-picture-demo/solar-patrol.html) · [查看完整界面](assets/previews/solar-patrol.webp)

![光罩和板面成像示意，标出巡航高度、板面照射宽度、接触前沿和已显影区域](docs/media/solar-patrol-scan.svg)

下面的实录展示 A 排的连续扫描。暂停并选中进度条后，可用方向键每次前进或后退 0.05 秒。点击 A-04 的异常记录，可以回看光圈首次扫到热斑中心的时刻。[巡检操作与数据说明](docs/screens/solar-patrol.md)

[![跟随机位实录，机腹光圈沿半透明锥体下降，玻璃上逐渐形成热像](docs/media/solar-patrol-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/solar-patrol.html)

### 17 / 猎鹰九号 · 发射与回收

从发射架旁跟拍火箭穿过云层，在地球弧面前观察两级分离。选择「着陆点火」，切到「箭载」并用 0.25× 回放，可以沿着一级箭身看回收船靠近、支腿展开和烟羽沿甲板散开。108 秒的演示采用模拟轨迹，仪表显示同一时刻的一级状态。[镜头操作与数据说明](docs/screens/falcon-flight.md)

[查看 13.75 秒实录](docs/media/falcon-flight-demo.gif) · [高清截图](assets/previews/falcon-flight.webp)

[![猎鹰九号实录，从升空、级间分离到再入，切换箭载视角观察一级在海上回收船着陆](docs/media/falcon-flight-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/falcon-flight.html)

### 18 / 云序中心 · 智慧楼宇

点击楼宇进入三维剖面。三座楼共 42 层，可以按房间查看人数与温度，单独开关灯带。选择「安防监控」查看水庭、南门、停车场与空中连廊，或在「生态绿化」中定位绿地并开启模拟喷灌。所有数据和监控画面都来自本地演示。[操作与渲染说明](docs/screens/lumina.md)

[查看 14 秒实录](docs/media/lumina-demo.gif) · [高清截图](assets/previews/lumina.webp)

[![云序中心实录，环绕三座塔楼，进入楼层剖面切换灯光，查看水庭监控、喷灌和环路车流](docs/media/lumina-demo.gif)](https://yinweinidongle.github.io/screen-picture-demo/lumina.html)

### 19—30 / 全景巡航

[进入十二个场景](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=voyage) · [操作指南与模拟源码](docs/screens/voyage.md)

想看机械交接，可以从无人码头或立体物流开始。想体验尺度变化，可以从全球气象进入风眼，或沿服务器下钻至芯片封装。每屏有五个机位，支持自动巡航、自由环绕、暂停和沉浸模式。下方动图均录自浏览器，点击 GIF 查看。

| 场景                                                                                                 | 体验重点                       | 演示素材                                                                                   |
| ---------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------ |
| [19 · 潮汐港 · 无人码头调度中心](https://yinweinidongle.github.io/screen-picture-demo/tideport.html) | 岸桥联动 · 海面反射 · 单箱追踪 | [GIF](docs/media/voyage/tideport-demo.gif) · [高清图](assets/previews/tideport.webp)       |
| [20 · 澈算 · AI 智算中心](https://yinweinidongle.github.io/screen-picture-demo/flux-core.html)       | 液冷循环 · 分层拆解 · 温度场   | [GIF](docs/media/voyage/flux-core-demo.gif) · [高清图](assets/previews/flux-core.webp)     |
| [21 · 深澜 · 深海科考](https://yinweinidongle.github.io/screen-picture-demo/blue-abyss.html)         | 深潜回放 · 水下散射 · 声呐扫描 | [GIF](docs/media/voyage/blue-abyss-demo.gif) · [高清图](assets/previews/blue-abyss.webp)   |
| [22 · 凌空 · 国际机场](https://yinweinidongle.github.io/screen-picture-demo/skyport.html)            | 航班调度 · 地面服务 · 机场灯光 | [GIF](docs/media/voyage/skyport-demo.gif) · [高清图](assets/previews/skyport.webp)         |
| [23 · 岩脉 · 智慧矿山](https://yinweinidongle.github.io/screen-picture-demo/strata.html)             | 地质剖切 · 井下运输 · 应力分布 | [GIF](docs/media/voyage/strata-demo.gif) · [高清图](assets/previews/strata.webp)           |
| [24 · 风眼 · 全球气象观测](https://yinweinidongle.github.io/screen-picture-demo/cyclone.html)        | 体积云 · 三维风场 · 气象回放   | [GIF](docs/media/voyage/cyclone-demo.gif) · [高清图](assets/previews/cyclone.webp)         |
| [25 · 微光 · 晶圆制造](https://yinweinidongle.github.io/screen-picture-demo/wafer-fab.html)          | 晶圆加工 · 自动搬运 · 晶粒检测 | [GIF](docs/media/voyage/wafer-fab-demo.gif) · [高清图](assets/previews/wafer-fab.webp)     |
| [26 · 星穹 · 轨道空间站](https://yinweinidongle.github.io/screen-picture-demo/orbital-lab.html)      | 在轨巡航 · 飞船对接 · 舱内漫游 | [GIF](docs/media/voyage/orbital-lab-demo.gif) · [高清图](assets/previews/orbital-lab.webp) |
| [27 · 城脉 · 地下管网](https://yinweinidongle.github.io/screen-picture-demo/subterra.html)           | 城市剖面 · 管网流向 · 分区调度 | [GIF](docs/media/voyage/subterra-demo.gif) · [高清图](assets/previews/subterra.webp)       |
| [28 · 岚海 · 海上风电场](https://yinweinidongle.github.io/screen-picture-demo/wind-shelf.html)       | 海上风场 · 阵列尾流 · 海缆集电 | [GIF](docs/media/voyage/wind-shelf-demo.gif) · [高清图](assets/previews/wind-shelf.webp)   |
| [29 · 纵横 · 立体物流中心](https://yinweinidongle.github.io/screen-picture-demo/cargo-grid.html)     | 自动仓储 · 穿梭车 · 订单追踪   | [GIF](docs/media/voyage/cargo-grid-demo.gif) · [高清图](assets/previews/cargo-grid.webp)   |
| [30 · 曜环 · 智慧体育场](https://yinweinidongle.github.io/screen-picture-demo/stadium.html)          | 屋顶联动 · 座席分析 · 人流模拟 | [GIF](docs/media/voyage/stadium-demo.gif) · [高清图](assets/previews/stadium.webp)         |

### 31—42 / 棱镜实验室

[进入十二个场景](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=prism) · [操作指南与模拟源码](docs/screens/prism.md) · [下载离线合集](https://yinweinidongle.github.io/screen-picture-demo/prism-offline.zip)

每个场景有五个机位。可从桥形示意图选择测点视角，沿林间小径切换观察位置，或用织物小样进入微距。手机上点两侧按钮展开详细图表。音乐厅需要主动点播放，导入的音频仅在当前浏览器中使用。

| 场景                                                                                                | 交互                           | 实机演示                                                                                  |
| --------------------------------------------------------------------------------------------------- | ------------------------------ | ----------------------------------------------------------------------------------------- |
| [31 · 心源 · 数字心脏](https://yinweinidongle.github.io/screen-picture-demo/pulse.html)             | 心腔剖面 · 搏动节律 · 微观血流 | [GIF](docs/media/prism/pulse-demo.gif) · [高清图](assets/previews/pulse.webp)             |
| [32 · 熔境 · 火山观测站](https://yinweinidongle.github.io/screen-picture-demo/caldera.html)         | 熔岩流 · 火山剖面 · 地震波     | [GIF](docs/media/prism/caldera-demo.gif) · [高清图](assets/previews/caldera.webp)         |
| [33 · 奇点 · 黑洞引力实验室](https://yinweinidongle.github.io/screen-picture-demo/singularity.html) | 引力透镜 · 吸积盘 · 光路实验   | [GIF](docs/media/prism/singularity-demo.gif) · [高清图](assets/previews/singularity.webp) |
| [34 · 极境 · 冰川科考](https://yinweinidongle.github.io/screen-picture-demo/floe.html)              | 极光光幕 · 冰层剖面 · 崩解回放 | [GIF](docs/media/prism/floe-demo.gif) · [高清图](assets/previews/floe.webp)               |
| [35 · 回响 · 音乐厅声学实验室](https://yinweinidongle.github.io/screen-picture-demo/resonance.html) | 空间声场 · 音乐导入 · 反射路径 | [GIF](docs/media/prism/resonance-demo.gif) · [高清图](assets/previews/resonance.webp)     |
| [36 · 折光 · 光学镜头实验室](https://yinweinidongle.github.io/screen-picture-demo/optica.html)      | 镜组拆解 · 光路追踪 · 成像实验 | [GIF](docs/media/prism/optica-demo.gif) · [高清图](assets/previews/optica.webp)           |
| [37 · 凌峰 · 高山滑雪竞技](https://yinweinidongle.github.io/screen-picture-demo/descent.html)       | 雪粉轨迹 · 双线对比 · 分段计时 | [GIF](docs/media/prism/descent-demo.gif) · [高清图](assets/previews/descent.webp)         |
| [38 · 弦桥 · 跨海大桥](https://yinweinidongle.github.io/screen-picture-demo/span.html)              | 车流荷载 · 桥梁振型 · 应力着色 | [GIF](docs/media/prism/span-demo.gif) · [高清图](assets/previews/span.webp)               |
| [39 · 遗珍 · 数字文物修复](https://yinweinidongle.github.io/screen-picture-demo/relic.html)         | 碎片拼合 · 微距釉色 · 修复对照 | [GIF](docs/media/prism/relic-demo.gif) · [高清图](assets/previews/relic.webp)             |
| [40 · 森息 · 森林生态](https://yinweinidongle.github.io/screen-picture-demo/canopy.html)            | 林下光束 · 四季物候 · 溪流微观 | [GIF](docs/media/prism/canopy-demo.gif) · [高清图](assets/previews/canopy.webp)           |
| [41 · 经纬 · 数字织物实验室](https://yinweinidongle.github.io/screen-picture-demo/selvedge.html)    | 布料力学 · 经纬组织 · 丝绸光泽 | [GIF](docs/media/prism/selvedge-demo.gif) · [高清图](assets/previews/selvedge.webp)       |
| [42 · 潮涌 · 订单簿数据艺术](https://yinweinidongle.github.io/screen-picture-demo/orderflow.html)   | 深度地形 · 逐笔回放 · 订单撮合 | [GIF](docs/media/prism/orderflow-demo.gif) · [高清图](assets/previews/orderflow.webp)     |

### 43—54 / 科学前沿

[进入新展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=frontier) · [场景指南与模型边界](docs/screens/frontier.md) · [手机横屏](docs/media/frontier/landscape.webp) · [下载离线合集](https://yinweinidongle.github.io/screen-picture-demo/frontier-offline.zip)

五个科学实验、五个能源化工现场，以及智研和云阶，每屏都有五个机位。按 `1` 至 `5` 切换视角，`H` 隐藏或恢复仪表。上方的「演示」表示读数来自本地程序。智研用可复算的加权评分演示方案选优，全程无需外部 AI 服务。

| 场景                                                                                                   | 重点                             | 页面实录                                                                                             |
| ------------------------------------------------------------------------------------------------------ | -------------------------------- | ---------------------------------------------------------------------------------------------------- |
| [43 · 冰迹 · 冰下中微子天文台](https://yinweinidongle.github.io/screen-picture-demo/ice-array.html)    | 冰下阵列 · 光子时序 · 径迹重建   | [动图](docs/media/frontier/ice-array-demo.webp) · [截图](assets/previews/ice-array.webp)             |
| [44 · 叠境 · 魔角双层石墨烯](https://yinweinidongle.github.io/screen-picture-demo/moire.html)          | 原子晶格 · 莫尔干涉 · 角度微调   | [动图](docs/media/frontier/moire-demo.webp) · [截图](assets/previews/moire.webp)                     |
| [45 · 星痕 · 系外行星大气光谱](https://yinweinidongle.github.io/screen-picture-demo/transit.html)      | 凌星观测 · 红外光谱 · 大气剖面   | [动图](docs/media/frontier/transit-demo.webp) · [截图](assets/previews/transit.webp)                 |
| [46 · 脉络 · 果蝇全脑连接组](https://yinweinidongle.github.io/screen-picture-demo/connectome.html)     | 纤维追踪 · 连接层级 · 图谱检索   | [动图](docs/media/frontier/connectome-demo.webp) · [截图](assets/previews/connectome.webp)           |
| [47 · 光瞬 · 阿秒电子动力学](https://yinweinidongle.github.io/screen-picture-demo/attosecond.html)     | 泵浦探测 · 电子波包 · 时频图     | [动图](docs/media/frontier/attosecond-demo.webp) · [截图](assets/previews/attosecond.webp)           |
| [48 · 逐日 · 塔式光热与熔盐储能](https://yinweinidongle.github.io/screen-picture-demo/heliostat.html)  | 镜场追日 · 熔盐储热 · 昼夜循环   | [动图](docs/media/frontier/heliostat-demo.webp) · [截图](assets/previews/heliostat.webp)             |
| [49 · 氢源 · 绿氢电解槽](https://yinweinidongle.github.io/screen-picture-demo/electrolyzer.html)       | 部件拆解 · 质子迁移 · 两相流     | [动图](docs/media/frontier/electrolyzer-demo.webp) · [截图](assets/previews/electrolyzer.webp)       |
| [50 · 岩封 · 二氧化碳地质封存](https://yinweinidongle.github.io/screen-picture-demo/carbon-vault.html) | 地下剖面 · 羽流演化 · 监测井     | [动图](docs/media/frontier/carbon-vault-demo.webp) · [截图](assets/previews/carbon-vault.webp)       |
| [51 · 馏程 · 原油分馏塔](https://yinweinidongle.github.io/screen-picture-demo/refinery.html)           | 分层塔盘 · 物料流向 · 馏分分布   | [动图](docs/media/frontier/refinery-demo.webp) · [截图](assets/previews/refinery.webp)               |
| [52 · 离子旅程 · 锂电池内部](https://yinweinidongle.github.io/screen-picture-demo/ion-cell.html)       | 卷绕电芯 · 微观迁移 · 充放电     | [动图](docs/media/frontier/ion-cell-demo.webp) · [截图](assets/previews/ion-cell.webp)               |
| [53 · 智研 · 自主研究系统](https://yinweinidongle.github.io/screen-picture-demo/research-engine.html)  | 多智能体 · 方案推演 · 多目标权衡 | [动图](docs/media/frontier/research-engine-demo.webp) · [截图](assets/previews/research-engine.webp) |
| [54 · 云阶 · 立体超级城市](https://yinweinidongle.github.io/screen-picture-demo/sky-city.html)         | 立体交通 · 分层剖切 · 跨层换乘   | [动图](docs/media/frontier/sky-city-demo.webp) · [截图](assets/previews/sky-city.webp)               |

### 55—66 / 维度

[从这里开始](docs/screens/dimensions.md) · [在线体验](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=dimensions) · [下载离线合集](https://yinweinidongle.github.io/screen-picture-demo/dimensions-offline.zip)

[![旋转视角，观察悬片组成的空间错视](docs/media/dimensions/anamorph-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/anamorph.html)

| 大屏                                                                                               | 交互                           | 演示                                                                                             |
| -------------------------------------------------------------------------------------------------- | ------------------------------ | ------------------------------------------------------------------------------------------------ |
| [55 · 时序 · 机械腕表](https://yinweinidongle.github.io/screen-picture-demo/calibre.html)          | 机械传动 · 机芯拆解 · 摆轮微距 | [动图](docs/media/dimensions/calibre-demo.webp) · [截图](assets/previews/calibre.webp)           |
| [56 · 千羽 · 无人机光影秀](https://yinweinidongle.github.io/screen-picture-demo/drone-ballet.html) | 万机编队 · 轨迹变形 · 夜景倒影 | [动图](docs/media/dimensions/drone-ballet-demo.webp) · [截图](assets/previews/drone-ballet.webp) |
| [57 · 潜境 · 水下溶洞](https://yinweinidongle.github.io/screen-picture-demo/cenote.html)           | 第一视角 · 洞穴测绘 · 水下光束 | [动图](docs/media/dimensions/cenote-demo.webp) · [截图](assets/previews/cenote.webp)             |
| [58 · 透界 · 工业 CT](https://yinweinidongle.github.io/screen-picture-demo/tomogram.html)          | 体绘制 · 正交切片 · 缺陷定位   | [动图](docs/media/dimensions/tomogram-demo.webp) · [截图](assets/previews/tomogram.webp)         |
| [59 · 万羽 · 鸟群行为](https://yinweinidongle.github.io/screen-picture-demo/murmuration.html)      | 群体运动 · 邻域观察 · 暮色湿地 | [动图](docs/media/dimensions/murmuration-demo.webp) · [截图](assets/previews/murmuration.webp)   |
| [60 · 幻构 · 空间错视美术馆](https://yinweinidongle.github.io/screen-picture-demo/anamorph.html)   | 透视对齐 · 空间装置 · 光影投射 | [动图](docs/media/dimensions/anamorph-demo.webp) · [截图](assets/previews/anamorph.webp)         |
| [61 · 瞬身 · 运动捕捉](https://yinweinidongle.github.io/screen-picture-demo/kinetic.html)          | 骨架追踪 · 姿态叠加 · 逐帧分析 | [动图](docs/media/dimensions/kinetic-demo.webp) · [截图](assets/previews/kinetic.webp)           |
| [62 · 重现 · 多视角三维重建](https://yinweinidongle.github.io/screen-picture-demo/photogram.html)  | 多视角 · 点云重建 · 相机视锥   | [动图](docs/media/dimensions/photogram-demo.webp) · [截图](assets/previews/photogram.webp)       |
| [63 · 折界 · 可展开结构](https://yinweinidongle.github.io/screen-picture-demo/crease.html)         | 刚性折纸 · 展开面积 · 几何约束 | [动图](docs/media/dimensions/crease-demo.webp) · [截图](assets/previews/crease.webp)             |
| [64 · 榫境 · 木构斗拱](https://yinweinidongle.github.io/screen-picture-demo/dougong.html)          | 榫卯节点 · 木构装配 · 传力路径 | [动图](docs/media/dimensions/dougong-demo.webp) · [截图](assets/previews/dougong.webp)           |
| [65 · 星移 · 星空时空漫游](https://yinweinidongle.github.io/screen-picture-demo/parallax.html)     | 恒星视差 · 星座纵深 · 时间推演 | [动图](docs/media/dimensions/parallax-demo.webp) · [截图](assets/previews/parallax.webp)         |
| [66 · 四维 · 高维投影实验室](https://yinweinidongle.github.io/screen-picture-demo/hyperspace.html) | 四维旋转 · 截面投影 · 参数曲面 | [动图](docs/media/dimensions/hyperspace-demo.webp) · [截图](assets/previews/hyperspace.webp)     |

## 本地开发

需要 **Node.js 22+** 和 **Python 3.10+**。CI 使用 Node.js 24、Python 3.13；依赖版本保存在 `package-lock.json` 和 `requirements.txt`。

```bash
git clone https://github.com/yinweinidongle/screen-picture-demo.git
cd screen-picture-demo
npm ci
npm run setup
npm run dev
```

打开 `http://127.0.0.1:5173/home.html`。保存源码后会重新构建，刷新页面查看。`setup` 创建项目 `.venv`，无需向系统 Python 安装依赖。

```bash
npm run build        # dist/ 网站 + dist/standalone/ 离线单文件 + 源码 ZIP
npm run export:voyage # 全景巡航与独立首页打包为 dist/voyage-offline.zip
npm run export:prism  # 棱镜实验室与独立首页打包为 dist/prism-offline.zip
npm run export:dimensions # 维度系列与独立首页打包为 dist/dimensions-offline.zip
npm run capture:dimensions -- calibre # 截取腕表封面和机位图
npm run record:dimensions -- calibre # 录制腕表操作动图
npm run export:frontier # 科学前沿与独立首页打包为 dist/frontier-offline.zip
npm run capture:frontier -- moire  # 构建后截取「叠境」封面及十张机位图
npm run record:frontier -- moire   # 从本地页面录制「叠境」操作动图
npm start            # 只预览已生成的 dist/，本机 5173 端口
npm run check        # JS 语法和大屏注册配置
npm test             # 构建契约与预览服务测试
npm run format:check # 统一格式
npx playwright install chromium
npm run test:browser # Chromium 交互，CI 另外保存截图和失败 trace
```

`npm run build:web` 只生成网站，`npm run build:standalone` 导出离线页。`build:wind`、`build:factory`、`build:population`、`build:inspection`、`build:home` 可单独更新目标。网站版使用本地托管的内容哈希资源，复用 Three.js/D3 并支持缓存；离线文件将依赖内嵌，不依赖 CDN。[离线文件目录](https://yinweinidongle.github.io/screen-picture-demo/standalone/home.html) · [完整源码包](https://yinweinidongle.github.io/screen-picture-demo/screen-picture-source.zip)。Home 实时预览推荐使用 HTTP。

## 从哪里改

```text
config/screens.json       大屏注册表：Home 卡片、入口、标签、尺寸
src/home/                 展厅模板、卡片模板、样式和预览管理
src/screens/<id>/         各大屏 template.html / styles.css / app.js / model.js
src/shared/runtime.js     舞台适配与清理回调
src/shared/voyage/        三维场景共用的手势、相机、批量建模、着色器和图表
src/shared/prism/         棱镜实验室共用的曲面、交互控件、移动界面与 SVG 流光
src/shared/frontier/      科学前沿共用的场景光照、相机过渡、图表与移动布局
assets/                   本地依赖、地图、纹理、模型和预览；附来源清单
scripts/                  确定性构建、预览服务和新增大屏生成器
tests/                    构建、HTTP 服务与浏览器交互检查
docs/                     架构、素材、性能记录、场景说明和实际录屏
.github/                  CI / Pages、Issue 表单、PR 模板和依赖更新
```

新增大屏从 `npm run new:screen -- solar` 开始；Home 随注册表自动更新。详见 [贡献指南](CONTRIBUTING.md)、[新增大屏教程](docs/adding-a-screen.md)、[渲染架构](docs/architecture.md)。设计、模型、Shader、图表、测试、文档和无障碍都可以参与；从 [入门任务](https://github.com/yinweinidongle/screen-picture-demo/labels/good%20first%20issue) 认领一个聚焦的问题。

风机默认视角的绘制调用从 493 降为 131，几何对象从 379 降为 92；测量条件、限制和复现方式见 [性能记录](docs/performance.md)。浏览器截图供审阅，目前尚未建立跨 GPU 的像素级视觉回归基线。

## 发布与许可

PR 自动运行构建、格式、单元测试和 Chromium 交互检查；合并 `master` 后由 GitHub Actions 发布 `dist/` 到 Pages。`index.html` 和 `home.html` 均为展厅。开发者提交源码，生成目录不入库。

原创代码、程序化几何和工厂网格采用 **[MIT](LICENSE)**。地图和地形来自 Natural Earth 公共领域数据。Solar System Scope 的地球贴图和 Arion Digital 的 Aventador 模型采用 CC BY 4.0。风洞影棚 HDRI 采用 CC0，生成的美术素材及第三方软件各自保留许可。[素材声明](THIRD_PARTY_NOTICES.md) · [来源清单](assets/manifest.json) · [重建方法](docs/assets.md)

所有统计和设备控制均为演示。参考图重建案例中，不可见结构与尺寸为示意。总装车间使用原项目的车身和底盘 GLB 及工位运动程序。全景巡航、棱镜实验室和科学前沿支持桌面与手机，窄屏时数据面板改为侧栏。早期大屏按固定设计比例适配窗口，建议横屏浏览。
