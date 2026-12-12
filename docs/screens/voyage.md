# 全景巡航 · 十二个三维大屏

[展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=voyage) · [English](voyage.en.md) · [返回项目说明](../../README.md)

从岸桥上悬着的一个货箱开始，跟到集装箱堆场。想换个尺度，可以在「微光」点开单个晶粒，或从「风眼」拉远到地球全景。每个大屏都有五个预设机位和独立的模拟数据。

![十二个 WebGL 大屏的实机截图](../media/voyage/overview.webp)

## 逐个体验

| 编号 | 场景                                                                                            | 操作建议                                                                                                 | 模拟源码与实录                                                                                         |
| ---- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 19   | [潮汐港 · 无人码头调度中心](https://yinweinidongle.github.io/screen-picture-demo/tideport.html) | 选择「吊装跟随」，沿装卸进度找到吊具落到无人车的瞬间。切到「无人运输」跟车，再在「堆场俯瞰」打开热力图。 | [`voyage.js`](../../src/screens/tideport/voyage.js) · [GIF](../media/voyage/tideport-demo.gif)         |
| 20   | [澈算 · AI 智算中心](https://yinweinidongle.github.io/screen-picture-demo/flux-core.html)       | 从冷通道进入服务器，拖动拆解进度。切换到热场分布，提高负载后再增加流量，观察温度与功耗如何联动。         | [`telemetry.js`](../../src/screens/flux-core/telemetry.js) · [GIF](../media/voyage/flux-core-demo.gif) |
| 21   | [深澜 · 深海科考](https://yinweinidongle.github.io/screen-picture-demo/blue-abyss.html)         | 先降低下潜深度，再启动自动下潜。进入舷窗视角调节探照灯，切到热液烟囱和海底测绘，记录一组读数。           | [`survey.js`](../../src/screens/blue-abyss/survey.js) · [GIF](../media/voyage/blue-abyss-demo.gif)     |
| 22   | [凌空 · 国际机场](https://yinweinidongle.github.io/screen-picture-demo/skyport.html)            | 对比起飞与进场两条航班回放。在机翼视角拖动进度观察起落架，切到夜航，在机位图选择不同停机位。             | [`schedule.js`](../../src/screens/skyport/schedule.js) · [GIF](../media/voyage/skyport-demo.gif)       |
| 23   | [岩脉 · 智慧矿山](https://yinweinidongle.github.io/screen-picture-demo/strata.html)             | 移动纵向剖切位置露出巷道，跟随矿车。切到通风网络调节风机，再进入应力分析，选取测点并改变模拟载荷。       | [`geology.js`](../../src/screens/strata/geology.js) · [GIF](../media/voyage/strata-demo.gif)           |
| 24   | [风眼 · 全球气象观测](https://yinweinidongle.github.io/screen-picture-demo/cyclone.html)        | 由全球观测进入风眼近景，逐段回看 72 小时的模拟路径。切到雨带剖面，分别改变采样距离和高度。               | [`forecast.js`](../../src/screens/cyclone/forecast.js) · [GIF](../media/voyage/cyclone-demo.gif)       |
| 25   | [微光 · 晶圆制造](https://yinweinidongle.github.io/screen-picture-demo/wafer-fab.html)          | 从机械移载切到步进曝光，在右侧晶圆图点选晶粒。用「下一处缺陷」逐个比较坐标和分级。                       | [`process.js`](../../src/screens/wafer-fab/process.js) · [GIF](../media/voyage/wafer-fab-demo.gif)     |
| 26   | [星穹 · 轨道空间站](https://yinweinidongle.github.io/screen-picture-demo/orbital-lab.html)      | 在太阳翼视角手动改变转角，切换日照后恢复自动对日。选择交会阶段，再到舱内查看不同实验载荷。               | [`orbit.js`](../../src/screens/orbital-lab/orbit.js) · [GIF](../media/voyage/orbital-lab-demo.gif)     |
| 27   | [城脉 · 地下管网](https://yinweinidongle.github.io/screen-picture-demo/subterra.html)           | 用抬升滑杆分离街区和地下管网。选择管线查看支路，再到泵房和雨水调蓄页调节用水需求、降雨峰值与时刻。       | [`network.js`](../../src/screens/subterra/network.js) · [GIF](../media/voyage/subterra-demo.gif)       |
| 28   | [岚海 · 海上风电场](https://yinweinidongle.github.io/screen-picture-demo/wind-shelf.html)       | 选一台风机，改变来流方位，观察阵列尾流。模拟停机后对比场站功率，再沿海底集电线路观察海上升压站。         | [`forecast.js`](../../src/screens/wind-shelf/forecast.js) · [GIF](../media/voyage/wind-shelf-demo.gif) |
| 29   | [纵横 · 立体物流中心](https://yinweinidongle.github.io/screen-picture-demo/cargo-grid.html)     | 依次选择不同订单，跟随货箱离开货架。点选读码复核观察扫描，再到分拣出库核对货箱去向。                     | [`dispatch.js`](../../src/screens/cargo-grid/dispatch.js) · [GIF](../media/voyage/cargo-grid-demo.gif) |
| 30   | [曜环 · 智慧体育场](https://yinweinidongle.github.io/screen-picture-demo/stadium.html)          | 在场馆全景开合屋盖，从观众席切换灯光秀。选择看台分区，再拖动 22 分钟的散场回放，比较在场与离场人数。     | [`attendance.js`](../../src/screens/stadium/attendance.js) · [GIF](../media/voyage/stadium-demo.gif)   |

## 镜头和面板

- 拖动空白区域环绕主体，滚轮或双指捏合缩放。双击或按 `R` 恢复当前机位。手动调整镜头会结束自动巡航。
- 按 `1` 到 `5` 切换机位，左右方向键逐个切换，`Home` 回到第一个机位。按 `+`、`-` 调整远近。
- 「巡航」会开始播放并依次切换五个机位。点击顶部播放键可暂停或继续。焦点在画面时也可使用空格键。
- 按 `H` 隐藏或显示操作面板。`Esc` 优先关闭侧栏或退出沉浸模式，普通状态下返回首个机位。
- 手机和窄屏上，点击标题下方的两个按钮可分别打开左右面板。用「收起」或点击外侧关闭。启用系统「减少动态效果」后，页面默认暂停，切换镜头直接到位。

## 本地预览与离线使用

在仓库根目录运行 `npm ci`、`npm run setup`、`npm run build` 和 `npm start`。打开 `http://127.0.0.1:5173/home.html?filter=voyage`。例如 `stadium.html?view=2&hold=1` 可以直接查看暂停的座席热区。网址中的 `view` 从 0 开始计数。

运行 `npm run export:voyage` 可单独生成 `dist/voyage-offline.zip`。完整解压后双击 `home.html` 即可浏览这十二个大屏。

`dist/standalone/` 中的每个大屏都是独立 HTML。将 `home.html` 和大屏文件放在同一目录即可通过离线展厅访问。展厅每次只运行一个实时预览。场景内的标志可返回展厅。

浏览器支持 WebGL 2 时直接渲染三维场景。缺少 WebGL 2 或图形上下文丢失时，界面会标明「静态预览」。此时仍可选择机位和操作数据面板，三维画面来自五组横竖屏实拍截图。静态画面不会响应自由旋转、物体拾取、参数变化或时间推进。恢复图形环境后刷新页面可重新进入三维模式。

## 修改与验证

- [场景注册表](../../config/screens.json) 决定卡片顺序和文案。每个 `src/screens/<id>/` 保存模板、面板、材质和模型。`app.js` 连接控件，`scene.js` 组成场景，上表的模拟模块负责计算对应时刻的状态。
- [共用舞台](../../src/shared/voyage/stage.js) 处理手势、镜头过渡、资源回收和动态分辨率。[几何工具](../../src/shared/voyage/fabric.js) 批量构造重复部件。[镜头处理](../../src/shared/voyage/lens.js) 完成泛光、接触阴影和色调映射。海洋与地球材质分别在 [sea.js](../../src/shared/voyage/sea.js) 和 [planet.js](../../src/shared/voyage/planet.js)。
- 运行 `npm test` 检查模拟连续性和统计关系。执行 `npx playwright install chromium`，构建后运行 `npm run test:browser -- voyage` 检查展厅、离线入口、静态回退和三维控件。[预览素材更新方法](../assets.md#voyage-gallery-captures) · [60 个机位的渲染开销与复测方法](../performance.md#voyage)

## 数据范围

各场景中的航次、数值与动态过程均用于交互演示。图表和模型使用本地计算、预设曲线和示意参数。天气、应力、流体、交通、能耗和人流均经过简化，没有接入真实传感器。请勿用于工程计算、天气预报、现场调度或安全决策。演示 GIF 经过剪辑与变速。

[素材来源与授权](../licensing/voyage-assets.txt) · [第三方声明](../../THIRD_PARTY_NOTICES.md)
