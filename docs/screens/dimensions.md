# 维度 · 十二个空间实验

[展厅](https://yinweinidongle.github.io/screen-picture-demo/home.html?filter=dimensions) · [离线包](https://yinweinidongle.github.io/screen-picture-demo/dimensions-offline.zip) · [竖屏](../media/dimensions/portrait.webp) · [横屏](../media/dimensions/landscape.webp) · [English](dimensions.en.md)

![维度系列的十二个实机画面](../media/dimensions/overview.webp)

## 怎样操作

拖动场景旋转，滚轮或双指缩放，双击复位。用数字键 1–5 选机位，左右方向键切换，按 H 隐藏面板，R 复位，空格暂停。巡航会依次切换五个视点。点击左上角标志回到展厅。手机上用标题下方的两个按钮打开面板，按 Esc 可收起。

全部数据在浏览器内生成。系统启用减少动态效果时初始暂停。缺少 WebGL 2 时页面提供横竖两套静态机位，此时调节参数不会改变截图。离线使用请完整解压后打开 home.html，或单独打开其中任一大屏。

### 55 · 时序 · 机械腕表

转到摆轮，选择慢放，再拖动分层拆解。

Blender 零件与实例化齿轮共用五层装配轴。摆轮曲线按 2.5 Hz 正弦波生成，传动路径和动力储存用于说明结构，未求解齿面接触。

[场景](https://yinweinidongle.github.io/screen-picture-demo/calibre.html) · [渲染实现](../../src/screens/calibre/scene.js) · [操作与图表](../../src/screens/calibre/app.js) · [演示动画](../media/dimensions/calibre-demo.webp)

### 56 · 千羽 · 无人机光影秀

从节目单选择星环漫游，拖到节目交界，切到单灯。

顶点着色器在四组各一万个位置之间插值。编号用于保持同一盏灯的身份，水面倒影另绘一次。没有计算真实飞行器的航路或避碰。

[场景](https://yinweinidongle.github.io/screen-picture-demo/drone-ballet.html) · [渲染实现](../../src/screens/drone-ballet/scene.js) · [操作与图表](../../src/screens/drone-ballet/app.js) · [演示动画](../media/dimensions/drone-ballet-demo.webp)

### 57 · 潜境 · 水下溶洞

选择沿洞道潜行，调低探灯，再打开洞图查看当前位置。

程序生成的水下通道，沿曲线采样横截面。片元着色器模拟水下吸收、岩石纹理和焦散，距离与深度为独立缩放的演示量。

[场景](https://yinweinidongle.github.io/screen-picture-demo/cenote.html) · [渲染实现](../../src/screens/cenote/scene.js) · [操作与图表](../../src/screens/cenote/app.js) · [演示动画](../media/dimensions/cenote-demo.webp)

### 58 · 透界 · 工业 CT

选择 02 缩孔，在右侧任意一张切片上拖动十字线，再调整方位角。

128³ 个体素同时驱动三张正交切片和 GPU 射线步进。橙色代表人工标注的缺陷，像素值不对应实测的材料密度。

[场景](https://yinweinidongle.github.io/screen-picture-demo/tomogram.html) · [渲染实现](../../src/screens/tomogram/scene.js) · [操作与图表](../../src/screens/tomogram/app.js) · [演示动画](../media/dimensions/tomogram-demo.webp)

### 59 · 万羽 · 鸟群行为

打开邻域机位，改变保持间距和方向一致，比较鸟群宽度。

2,400 个个体查询相邻网格，CPU 更新聚合、分离与对齐速度，GPU 批量绘制和振翅。柱图按水平位置分组，连线最多显示 28 个邻居。

[场景](https://yinweinidongle.github.io/screen-picture-demo/murmuration.html) · [渲染实现](../../src/screens/murmuration/scene.js) · [操作与图表](../../src/screens/murmuration/app.js) · [演示动画](../media/dimensions/murmuration-demo.webp)

### 60 · 幻构 · 空间错视美术馆

选择回环，从侧面观看，再点回到对齐点。

156 片悬片沿视线改变纵深，位置与尺寸按透视关系补偿。吻合度由相机和目标视点间距换算，未分析照片。

[场景](https://yinweinidongle.github.io/screen-picture-demo/anamorph.html) · [渲染实现](../../src/screens/anamorph/scene.js) · [操作与图表](../../src/screens/anamorph/app.js) · [演示动画](../media/dimensions/anamorph-demo.webp)

### 61 · 瞬身 · 运动捕捉

在连拍视角拖动动作帧，切换抱膝与屈体，再打开骨架。

用骨盆轨迹近似重心，角度曲线驱动分段人体。七个姿态用于对照。使用程序化动作和 Blender 部件，没有真人采集数据。

[场景](https://yinweinidongle.github.io/screen-picture-demo/kinetic.html) · [渲染实现](../../src/screens/kinetic/scene.js) · [操作与图表](../../src/screens/kinetic/app.js) · [演示动画](../media/dimensions/kinetic-demo.webp)

### 62 · 重现 · 多视角三维重建

点左侧相机查看相交射线，再比较稀疏特征、稠密点云与网格。

程序生成贝壳和 12 张投影视图，已知点对应关系，用两条视线最近点的中点重建样本。高斯光斑用点精灵绘制，没有训练 3DGS 或导入外部照片。

[场景](https://yinweinidongle.github.io/screen-picture-demo/photogram.html) · [渲染实现](../../src/screens/photogram/scene.js) · [操作与图表](../../src/screens/photogram/app.js) · [演示动画](../media/dimensions/photogram-demo.webp)

### 63 · 折界 · 可展开结构

选择长廊，打开空间包络，拖动折叠角。

以单位边长和 60° 锐角构建三浦折板，角度控制顶点、包络和面积曲线。忽略板材厚度与铰链间隙。

[场景](https://yinweinidongle.github.io/screen-picture-demo/crease.html) · [渲染实现](../../src/screens/crease/scene.js) · [操作与图表](../../src/screens/crease/app.js) · [演示动画](../media/dimensions/crease-demo.webp)

### 64 · 榫境 · 木构斗拱

从柱头逐层装到檐椽，选分解再合拢，点亮传力路径。

Blender 制作斗与拱，着色器合成木纹，九层装配按高度移动。路径与色彩只说明传力方向和相对强度，无结构验算。

[场景](https://yinweinidongle.github.io/screen-picture-demo/dougong.html) · [渲染实现](../../src/screens/dougong/scene.js) · [操作与图表](../../src/screens/dougong/app.js) · [演示动画](../media/dimensions/dougong-demo.webp)

### 65 · 星移 · 星空时空漫游

从地球视角选择一颗星，再切换到侧观。拖动模拟年代查看形状变化。

参考历元的近似距离取自[北斗七星](https://en.wikipedia.org/wiki/Big_Dipper#Stars)和[猎户座](https://en.wikipedia.org/wiki/Orion_%28constellation%29#Stars)的恒星表，单位为光年。为便于比较，两组星使用不同比例，角位置经过简化。年代滑块使用合成位移，未使用实测自行。

[场景](https://yinweinidongle.github.io/screen-picture-demo/parallax.html) · [渲染实现](../../src/screens/parallax/scene.js) · [操作与图表](../../src/screens/parallax/app.js) · [演示动画](../media/dimensions/parallax-demo.webp)

### 66 · 四维 · 高维投影实验室

暂停旋转，切换正十六胞体，在第四轴图中拖动切面位置。

在 XW 与 YW 平面作四维旋转，将顶点投影到三维。金色线段来自面与 W 等值面的相交。环面采用离散网格近似。

[场景](https://yinweinidongle.github.io/screen-picture-demo/hyperspace.html) · [渲染实现](../../src/screens/hyperspace/scene.js) · [操作与图表](../../src/screens/hyperspace/app.js) · [演示动画](../media/dimensions/hyperspace-demo.webp)

## 实现与复现

[共用控件](../../src/shared/dimensions/exhibit.js) 复用项目的镜头过渡、触摸操作、后处理和资源释放。[Blender 脚本](../../scripts/prepare_dimensions.py) 可重建腕表、木结构和人体部件。仓库提供生成后的三个 GLB，常规开发无需安装 Blender。见[素材制作](../assets.md#dimensions)、[性能测量](../performance.md#dimensions)和[授权](../licensing/dimensions-assets.txt)。
