# 地图孪生 · 一座城市，一座山

[在线展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=atlas) · [下载离线包](https://yinweinidongle.github.io/screen-picture-demo/atlas-offline.zip) · [地理数据说明](../licensing/atlas-assets.txt) · [English](atlas.en.md)

拖动旋转，按住 `Shift` 拖动平移。手机上点顶栏的十字箭头切换平移，再点一次恢复旋转。滚轮或双指缩放，双击或按 `R` 复位。按 `1` 到 `5` 切换机位，`H` 隐藏面板，空格暂停。按 `Tab` 聚焦交互图表后，用方向键微调，`Home` 与 `End` 跳到两端。

## 73 · 夜脉 · 曼哈顿交通孪生

[打开大屏](https://yinweinidongle.github.io/screen-picture-demo/manhattan.html) · [源码](../../src/screens/manhattan) · [高清预览](../../assets/previews/manhattan.webp)

[![沿布鲁克林桥进入下城，在俯视机位比较通行压力](../media/atlas/manhattan-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/manhattan.html)

1. 在「下城全景」中悬停查看楼高，点选建筑后查看右侧的屋顶高度、位置与编号。点「聚焦」飞近这栋楼。手机端点选后打开「地图图层」。
2. 拖动「跨河车流」曲线，在早高峰和傍晚之间比较入岛、出岛方向。点「推演」连续播放一天，点桥梁名称切换机位。
3. 选「俯瞰」，依次查看通行压力与楼高。可以分别开关路面灯流、跨河流向和地标。

[纽约建筑轮廓](https://data.cityofnewyork.us/d/5zhs-2jue)、[道路中心线](https://data.cityofnewyork.us/d/inkn-q76z)及[海岸线裁切后的普查区](https://data.cityofnewyork.us/d/63ge-mke6)来自 NYC Open Data。画面使用纽约下城及东河两岸的一部分数据。16,567 个轮廓经简化后按屋顶高度拉伸。楼高由英尺换算为米，不包含装饰天线。坐标取简化轮廓的外圈顶点均值。桥梁、窗灯、塔尖、船只与反射为程序化表现。

[楼群](../../src/screens/manhattan/skyline.js)按空间分块，用同一组顶点属性关联着色和拾取。路面灯流沿 5,572 段[道路](../../src/screens/manhattan/streets.js)绘制。三座桥的[双向曲线](../../src/screens/manhattan/traffic.js)按本地模拟时刻生成。通行压力是基于模拟流量的示意分布，空中连线表示流向。它们不提供实时路况或出行建议。

## 74 · 雪线 · 雷尼尔山地巡护

[打开大屏](https://yinweinidongle.github.io/screen-picture-demo/rainier.html) · [源码](../../src/screens/rainier) · [高清预览](../../assets/previews/rainier.webp)

[![跟随巡护直升机越过冰川，查看高程分层与等高线](../media/atlas/rainier-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/rainier.html)

1. 悬停查看地表高程和坡度，点击锁定测点，再点「定位」飞近山坡。切换机位可回到机下读数。
2. 在底部剖面图上拖动，飞机会移动到对应里程并暂停。白线是地面高程，橙线是模拟飞行高度。点击播放继续巡护，选「伴飞」从机侧观察，也可切换原速与六倍速。
3. 在「地形图」中开启 100 米等高线，切换高程或坡度着色。回到「自然」后调整模拟雪线，观察迎光坡和背光坡的积雪差异。

高程来自 [USGS 3DEP](https://www.usgs.gov/3d-elevation-program/about-3dep-products-services) 的 1 角秒数值地形。以约 46.852° N、121.760° W 为中心，取 24 × 24 公里范围。用双线性插值生成 769 × 769 格点，点距 31.25 米。画面纵向放大 1.18 倍以突出地势。[海拔和坡度](../../src/screens/rainier/elevation.js)始终使用未放大的高程。采样格点的最高值约 4,391 米，读数精度受原始分辨率、投影和插值影响。

[航线](../../src/screens/rainier/patrol.js)为虚构闭环，橙色地面线是它的垂直投影。直升机以地图符号比例绘制，随镜头距离改变大小。天气、积雪、远景山脊、航点、速度和对地高度均为示意。请勿用于实际导航、飞行或救援。

## 离线与重建

离线包解压后打开 `home.html`，也可单独保存 `manhattan.html` 或 `rainier.html`。地图数据内嵌，无需在线地图服务或访问密钥。完整的三维交互需要 WebGL 2。缺少 WebGL 2 时，仍可查看五个静态机位和图表。

常规构建直接读取已入库的 `assets/geo/manhattan.bin` 和 `assets/geo/rainier.bin`。只在维护地理数据时才需要下载原始数据。

```sh
npm run setup
.venv/bin/python -m pip install -r requirements-assets.txt
.venv/bin/python scripts/prepare_atlas.py
.venv/bin/python scripts/verify_assets.py
npm run export:atlas
```

[生成脚本](../../scripts/prepare_atlas.py)按[来源清单](../../config/asset-sources.json)校验原始数据的 SHA-256。已有匹配缓存时可加 `--offline --cache 目录`。在线数据可能更新，若散列变化，请保留现有入库数据，核对版本、许可和差异后再更新。录屏和首页预览的生成步骤见[素材维护说明](../assets.md#atlas)。
