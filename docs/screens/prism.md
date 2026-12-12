# 棱镜实验室

[进入展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=prism) · [下载离线包](https://yinweinidongle.github.io/screen-picture-demo/prism-offline.zip) · [English](prism.en.md) · [返回 README](../../README.md)

[![棱镜实验室 12 个三维场景的实际画面](../media/prism/overview.webp)](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=prism)

## 先选一种玩法

| 序号 | 场景                                                                                           | 可以试试                                                                         | 数据与演示                                                                                              |
| ---- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| 31   | [心源 · 数字心脏](https://yinweinidongle.github.io/screen-picture-demo/pulse.html)             | 沿心动周期圆环拖到射血期，切入剖面观察心室容积，再沿循环路径进入微观血流。       | [`cycle.js`](../../src/screens/pulse/cycle.js) · [GIF](../media/prism/pulse-demo.gif)                   |
| 32   | [熔境 · 火山观测站](https://yinweinidongle.github.io/screen-picture-demo/caldera.html)         | 点地震图下的活动阶段，拖动波形回放喷发。换到热成像后调整横向风速。               | [`eruption.js`](../../src/screens/caldera/eruption.js) · [GIF](../media/prism/caldera-demo.gif)         |
| 33   | [奇点 · 黑洞引力实验室](https://yinweinidongle.github.io/screen-picture-demo/singularity.html) | 转动轨道观察盘面和暗影。在光路实验里调节碰撞参数，找出光线从逃逸到被捕获的位置。 | [`geodesic.js`](../../src/screens/singularity/geodesic.js) · [GIF](../media/prism/singularity-demo.gif) |
| 34   | [极境 · 冰川科考](https://yinweinidongle.github.io/screen-picture-demo/floe.html)              | 点选冰厚剖面的测点进入水下。启动崩解回放，拖动进度查看冰块触水和漂离。           | [`drift.js`](../../src/screens/floe/drift.js) · [GIF](../media/prism/floe-demo.gif)                     |
| 35   | [回响 · 音乐厅声学实验室](https://yinweinidongle.github.io/screen-picture-demo/resonance.html) | 在座次图点选座位，点入座，再点播放。用同一段音乐比较木饰面、绒幕和石材的混响。   | [`acoustics.js`](../../src/screens/resonance/acoustics.js) · [GIF](../media/prism/resonance-demo.gif)   |
| 36   | [折光 · 光学镜头实验室](https://yinweinidongle.github.io/screen-picture-demo/optica.html)      | 移动分解间距，收小光圈，切入折射光路改变入射角。点选不同对焦距离，比较虚化。     | [`tracer.js`](../../src/screens/optica/tracer.js) · [GIF](../media/prism/optica-demo.gif)               |
| 37   | [凌峰 · 高山滑雪竞技](https://yinweinidongle.github.io/screen-picture-demo/descent.html)       | 开启对照线 B，在分段表中定位旗门，切换头盔、跟拍和航拍视角。                     | [`race.js`](../../src/screens/descent/race.js) · [GIF](../media/prism/descent-demo.gif)                 |
| 38   | [弦桥 · 跨海大桥](https://yinweinidongle.github.io/screen-picture-demo/span.html)              | 沿桥形导航切到索力视图，移动测点，调节车流和风速，再比较三种振型。               | [`loads.js`](../../src/screens/span/loads.js) · [GIF](../media/prism/span-demo.gif)                     |
| 39   | [遗珍 · 数字文物修复](https://yinweinidongle.github.io/screen-picture-demo/relic.html)         | 先分离残片，再在补配页点击展开图中的缺口。选中一片，切到察釉并改变展灯方位。     | [`ceramic.js`](../../src/screens/relic/ceramic.js) · [GIF](../media/prism/relic-demo.gif)               |
| 40   | [森息 · 森林生态](https://yinweinidongle.github.io/screen-picture-demo/canopy.html)            | 在小径上选林冠或浅滩，切换季节和降水。选择夜访萤火会调至夏夜。                   | [`climate.js`](../../src/screens/canopy/climate.js) · [GIF](../media/prism/canopy-demo.gif)             |
| 41   | [经纬 · 数字织物实验室](https://yinweinidongle.github.io/screen-picture-demo/selvedge.html)    | 捏住布面拖动，拖动空白处转动相机。比较两端、整边和中点悬挂，再进入织法观察经纬。 | [`cloth.js`](../../src/screens/selvedge/cloth.js) · [GIF](../media/prism/selvedge-demo.gif)             |
| 42   | [潮涌 · 订单簿数据艺术](https://yinweinidongle.github.io/screen-picture-demo/orderflow.html)   | 点盘口一档查看队列，拖动分时走势定位，使用上一笔和下一笔核对同一时刻的多次成交。 | [`book.js`](../../src/screens/orderflow/book.js) · [GIF](../media/prism/orderflow-demo.gif)             |

## 手机竖屏

[![十二个场景在 390 × 844 下的首屏、导航与快捷操作](../media/prism/portrait.webp)](../media/prism/portrait.webp)

黑洞的五个视角沿轨道排列，滑雪的机位位于计时牌上方。文物右侧可以翻页，织物下方用实景缩略图选角度。点开上图可放大查看各页布局。

## 手机横屏

[![横屏下计时、播放、光圈与测量控件的独立布局](../media/prism/landscape.webp)](../media/prism/landscape.webp)

横屏时，滑雪的实时速度和回放进度分别放在左右下角。音乐厅把试听控制和座票并排，光学实验室将镜组目录放在左侧，右下角留给光圈尺。

## 视角与控制

- 每页都有五个机位，按 `1` 至 `5` 选择。左右方向键翻到相邻机位。「巡航」会自动切换。单击左上角标志可回到这个系列。
- 在场景上拖动旋转，使用滚轮或双指缩放。双击或按 `R` 复位。按 `H` 进入或退出沉浸模式，`Esc` 收起面板或退出沉浸模式。空格暂停或继续，焦点在按钮和输入框时保留控件原本的操作。
- 手机上点标题下方两侧的按钮打开图表。画面中保留常用操作，例如拖动地震记录、在冰厚剖面上滑动取样、变换织物色卡。系统启用「减少动态效果」时模拟默认暂停。
- 音乐厅默认静音，频谱显示模拟信号。点播放或选择能被当前浏览器解码的本地音频后显示实时频谱。文件留在浏览器内。方向键可以逐个选座。GIF 仅展示画面。
- 完整三维交互需要 WebGL 2。无可用上下文时，用各机位真实截取的横屏和竖屏画面替代三维渲染。仍可切换机位、查看图表。静态画面不会跟随参数改变。

## 模型边界

所有场景都使用本地演示数据。心脏形态和心电时序用于教学演示。火山、冰川和森林为虚拟场地。黑洞采用简化的光线积分与发射模型。镜头的光路使用几何光学，取景框使用独立的近似虚化。音乐厅的反射按矩形空间估算。滑雪路线来自预先积分的两次虚拟滑行。桥梁位移经过放大。器物为自创造型。织物采用粒子与距离约束。订单簿完全在内存中生成，只回放虚构委托，不连接交易市场。请勿用于医疗、预警、工程或投资决策。

## 改造和复现

1. 用 `npm run build` 生成网站和离线页面，或用 `npm run export:prism` 仅打包本系列。解压 `dist/prism-offline.zip` 后双击 `home.html`。保留 HTML 的相对位置。
2. 打开 [src/screens](../../src/screens) 下同名目录。各页的 `app.js` 组织控件和数据联动，`styles.css` 定义图表、导航和手机排版。三维场景使用 `scene.js`，订单簿使用 `terrain.js`。上表给出了各页的模拟代码。
3. [共用控件](../../src/shared/prism/ui.js) 提供 SVG 流光、曲线图和触摸采样，[几何工具](../../src/shared/prism/objects.js) 生成曲面、路径和着色器所需的几何体。[舞台](../../src/shared/voyage/stage.js) 负责相机、手势、动态分辨率和资源回收。
4. 安装 Chromium 后，运行 `npm run capture:prism -- pulse` 重拍指定场景的预览图与静态机位。省略场景 ID 可拍摄全部。织物页的导航取自机位图集，图集改变后要重新构建再重拍该页。最后运行 `npm run build` 和 `npm run capture:prism -- --gallery` 更新展厅截图与拼图，再构建一次使发布文件包含新素材。

[素材来源与使用说明](../licensing/prism-assets.txt) · [五份图像生成提示词](../licensing/prism-prompts.txt) · [性能记录](../performance.md)
