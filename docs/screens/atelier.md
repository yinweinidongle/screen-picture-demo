# 万象 · 六个交互场景

[在线展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=atelier) · [离线包](https://yinweinidongle.github.io/screen-picture-demo/atelier-offline.zip) · [桌面总览](../media/atelier/overview.webp) · [手机竖屏](../media/atelier/portrait.webp) · [手机横屏](../media/atelier/landscape.webp) · [English](atelier.en.md)

拖动画面旋转，滚轮或双指缩放，双击或按 `R` 复位。按 `1`–`5` 选择机位，按空格暂停或继续，按 `H` 隐藏面板。按 `Tab` 聚焦交互图表，方向键微调，`Page Up` / `Page Down` 调节十步，`Home` / `End` 跳到两端。窄屏可从顶部两个入口调出仪表，按 `Esc` 关闭。开启系统减少动态效果后，页面默认暂停。

数据在浏览器本地生成。设备缺少 WebGL 2 时，页面使用对应机位的横屏或竖屏预览图，静态画面不随参数重算。图中动画经过剪辑或变速，点击即可操作实际页面。

## 67 · 浮光 · 水母观测舱

[在线体验](https://yinweinidongle.github.io/screen-picture-demo/medusa.html) · [源码](../../src/screens/medusa) · [高清预览](../../assets/previews/medusa.webp)

拖动「收缩—舒张—静息」曲线，把水母停在一次脉动中的任意位置。切到伞缘观察细丝，再切换光谱、脉动频率或水流强度。

`pulse.js` 计算收缩比例，`tissue.js` 在顶点着色器中驱动伞体、口腕和触须。透明层叠加出发光边缘。频率与尺寸是演示参数，触须使用相位不同的曲线。

[![浮光 · 水母观测舱](../media/atelier/medusa-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/medusa.html)

## 68 · 焰轴 · 涡扇发动机

[在线体验](https://yinweinidongle.github.io/screen-picture-demo/turbofan.html) · [源码](../../src/screens/turbofan) · [高清预览](../../assets/previews/turbofan.webp)

选择「剖切」找到燃烧室，把「轴向间距」向右拖动，沿轴线展开各级。调整油门，比较 N1、N2 和推力。拖动温度图可以在进气至排气六处取样。

`engine.js` 沿轴向装配各级叶片、轴、机匣与管线，`alloy.js` 模拟条形光源在金属上的反射。转子按标示转速的 1/180 回放。`cycle.js` 使用简化关系，流线表示流向。

[![焰轴 · 涡扇发动机](../media/atelier/turbofan-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/turbofan.html)

## 69 · 环迹 · 土星观测

[在线体验](https://yinweinidongle.github.io/screen-picture-demo/saturn.html) · [源码](../../src/screens/saturn) · [高清预览](../../assets/previews/saturn.webp)

点击环带或拖动左下角剖面，选择一个距土星中心的半径。改变太阳高度和方位，观察环投在云层上的阴影。切换到北极和冰隙，比较两种观察尺度。

`orbit.js` 生成径向光学厚度示意曲线，并按圆轨道关系估算周期。`optics.js` 用同一条曲线渲染环与环影。行星尺度、主要环区和引力参数取自 [NASA/JPL](https://ssd.jpl.nasa.gov/astro_par.html) 与 [PDS 环系表](https://pds-rings.seti.org/saturn/saturn_tables.html)。云图、卫星位置和近景冰粒为示意，轨道缝隙中的周期指假想粒子。

[![环迹 · 土星观测](../media/atelier/saturn-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/saturn.html)

## 70 · 掠海 · 水翼帆船

[在线体验](https://yinweinidongle.github.io/screen-picture-demo/foiling.html) · [源码](../../src/screens/foiling) · [高清预览](../../assets/previews/foiling.webp)

拖动风向盘改变真风角，把风速从 4 节提到 18 节以上，观察船体离水。手动修改帆角会退出自动调帆。打开水翼机位，查看泡迹如何从翼尖向后扩散。

`sail.js` 根据示意极图估算航速与视风，`yacht.js` 生成船体、索具、船员与帆面。`sea.js` 在波浪网格上叠加周期法线、反光和尾流。场景压缩了航行距离，水翼升力与飞沫采用近似表现。

[![掠海 · 水翼帆船](../media/atelier/foiling-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/foiling.html)

## 71 · 绽形 · 大丽花图谱

[在线体验](https://yinweinidongle.github.io/screen-picture-demo/dahlia.html) · [源码](../../src/screens/dahlia) · [高清预览](../../assets/previews/dahlia.webp)

拖动花期或播放一次开花过程，观察外层先展开。调节花序分层，在花心打开螺旋引导线。切到总苞机位可以从背面观察花托和复叶。

`garden.js` 生成这朵样本的 144 片舌状花和 233 朵筒状花参数。`florets.js` 用相同的几何形变计算着色和阴影，`botany.js` 绘制叶脉。黄金角和花序数量用于讲解排列方式。

[![绽形 · 大丽花图谱](../media/atelier/dahlia-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/dahlia.html)

## 72 · 凌越 · 过山车动力学

[在线体验](https://yinweinidongle.github.io/screen-picture-demo/coaster.html) · [源码](../../src/screens/coaster) · [高清预览](../../assets/previews/coaster.webp)

先选择前排，再点「重看回环」。在纵剖图或俯视图上拖动可暂停并定位列车。切换黄昏和夜场，或以 0.5 倍速度观察倾侧转弯。

`track.js` 按弧长定位，用高度差、设定损耗、制动和提升段计算速度。回环入口与顶部的曲率半径不同。七节车厢各有独立姿态，法向载荷取首节所在轨道的局部方向。演示数据不适用于游乐设施设计或安全评估。

[![凌越 · 过山车动力学](../media/atelier/coaster-demo.webp)](https://yinweinidongle.github.io/screen-picture-demo/coaster.html)

[授权与参考数据](../licensing/atelier-assets.txt) · [复现录制与截图](../assets.md#atelier)
