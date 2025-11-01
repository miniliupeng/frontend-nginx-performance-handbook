# 第二章教程：性能的基石 —— 现代前端构建优化

欢迎来到第二章！在上一章中，我们通过 Lighthouse 明确了应用的性能瓶颈所在，尤其是巨大的网络负载（JS 包和图片）。

在本章中，我们将扮演“前端构建工程师”的角色，深入 Vite 的构建配置（底层为 Rollup），从源头上对打包产物进行“瘦身”和优化。我们将学习如何通过**代码分割、摇树优化、资源压缩**等手段，大幅度减小应用的体积，为性能的飞跃打下坚实的基础。

---

### 🎯 本章目标

1.  **实现产物可视化分析**：集成 `rollup-plugin-visualizer`，学会科学地分析包体积构成。
2.  **掌握摇树优化 (Tree Shaking)**：通过优化对 `lodash` 的引用，根除无效代码，减小主包体积。
3.  **实践代码分割 (Code Splitting)**：将 `ECharts` 这样的巨型库从主包中分离出去，实现按需加载。
4.  **学习静态资源优化**：掌握现代图片格式（AVIF/WebP）的应用和自动化压缩。
5.  **量化优化成果**：在本章结束时，重新部署并进行 Lighthouse 测试，用数据验证我们的构建优化带来了多大的性能提升。

---

### 🛠️ 操作步骤

#### **1. 实现产物可视化分析**

在动手优化之前，我们需要一个能“透视”打包结果的工具。Lighthouse 告诉我们 JS 包太大了，但没告诉我们具体是哪些库占用了体积。为此，我们引入 `rollup-plugin-visualizer`。

**a. 安装依赖**:

首先，进入第二章的应用目录，并安装该插件作为开发依赖。

```bash
cd 02-build-optimizations/app
pnpm add -D rollup-plugin-visualizer
```

**b. 配置 Vite**:

接下来，我们需要修改 `vite.config.ts` 文件，告诉 Vite 在构建时使用这个插件。

```typescript
// 02-build-optimizations/app/vite.config.ts

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({
      filename: 'stats.html', // 分析图生成的文件名
      open: true, // 在默认浏览器中自动打开文件
      gzipSize: true, // 显示 gzip 压缩大小
      brotliSize: true, // 显示 brotli 压缩大小
    }),
  ],
});
```
*   **[➡️ 查看本阶段的 vite.config.ts](./app/vite.config.ts)**

**c. 运行分析**:

现在，执行构建命令，亲眼看看我们应用的“家底”有多厚。

```bash
# 请确保当前在 app 目录下
pnpm run build
```

构建成功后，浏览器会自动弹出一个 `stats.html` 页面，其中用矩形树图展示了所有模块的体积。

---

#### **2. 分析打包产物，锁定优化目标**

我们得到的产物分析图如下，它像一张精准的“CT扫描图”，把我们应用的“肥胖”问题暴露无遗。

![Bundle Visualizer Report](./docs/bundle-visualizer-report.jpg)

**结论分析**:

从图中可以清晰地识别出几个**体积最大的“罪魁祸首”**：

1.  **`echarts` (巨无霸)**: 这是整个包中**体积最大**的部分，占据了近一半。像 ECharts 这样的巨型库，在首屏就全量加载是绝对不可接受的。它将是我们**代码分割 (Code Splitting)** 的主要目标。
2.  **`react-dom`**: 这是 React 的核心渲染库，属于必要成本，我们通常不会对它进行优化。
3.  **`lodash`**: 占据了相当可观的体积。考虑到我们只用到了其中的一个函数，这证明了 **Tree Shaking (摇树优化)** 在此失效了，整个库都被打包了进来。这将是我们**摇树优化**的完美案例。
4.  **`zrender`**: 这是 ECharts 依赖的底层渲染引擎，可以看作是 ECharts 体积的一部分。

**作战计划**:

根据这份“作战地图”，我们下一步的优化策略已经非常清晰：
*   **第一刀：优化 `lodash`**，修复 Tree Shaking 问题。
*   **第二刀：优化 `echarts`**，将其从主包中分离出去。

---

### ⚔️ 开始优化：第一刀 —— 修复 Lodash 的 Tree Shaking

**问题根源**:

我们最初在 `Projects.tsx` 中的写法是 `import _ from 'lodash';`。这种“全量导入”的方式，对于很多像 Lodash 这样没有完全适配 ES Modules 规范的老库来说，构建工具很难判断出我们到底使用了哪些函数。为了安全起见，它只能把整个库都打包进来，导致 Tree Shaking 完全失效。

**解决方案：按需导入**

解决方案就是“按需导入”。我们不应该再从 `'lodash'` 这个“大仓库”里拿东西，而是应该直接去拿那个具体的、独立的函数模块。

**a. 修改代码**:

我们修改 `02-build-optimizations/app/src/components/Projects.tsx` 文件，将导入方式从“全量导入”改为“按需导入”。

```typescript
// 错误的方式：全量导入
// import _ from 'lodash';

// 正确的方式：按需导入，只导入我们需要的函数
import chunk from 'lodash/chunk';

// ...

// 将 _.chunk(projectData, 2) 修改为 chunk(projectData, 2)
const chunkedProjects = chunk(projectData, 2);
```
*   **[➡️ 查看本阶段的 Projects.tsx](./app/src/components/Projects.tsx)**

**b. 验证结果**:

修改完毕后，我们再次执行 `pnpm run build`。新的产物分析图如下：

![Bundle Visualizer Report after Lodash optimization](./docs/bundle-visualizer-report-lodashed.jpg)

**疗效显著！**

对比优化前的报告，我们可以清晰地看到，`lodash` 那个巨大的矩形已经**几乎完全消失了**。我们仅仅通过修改一行 `import` 语句，就成功地从最终产物中移除了数十 KB（Gzip 压缩后）的不必要代码，Tree Shaking 成功生效！

---

### ⚔️ 第二刀：代码分割 —— “手术” ECharts

**问题根源**:

`echarts` 是我们应用中最大的依赖，但它所在的 `Chart` 组件并不在首屏的初始视口内，用户需要向下滚动才能看到。让所有用户在首次加载时就下载这个巨型库，是对带宽和加载时间的巨大浪费。

**解决方案：代码分割 (Code Splitting) 与动态导入**

我们可以告诉构建工具，将 `Chart` 组件的代码从主 JS 包中**分离**出去，打包成一个独立的 JS 文件。然后，只在**真正需要渲染这个组件时**，才去动态地加载它。React 为此提供了 `React.lazy` 和 `<Suspense>` 两个 API。

**a. 修改代码**:

我们修改 `02-build-optimizations/app/src/App.tsx` 文件，对 `Chart` 组件进行懒加载改造。

```typescript
// 02-build-optimizations/app/src/App.tsx

import React, { Suspense } from 'react';
// ... other imports

// 1. 不再静态导入 Chart 组件
// import Chart from './components/Chart';

// 2. 使用 React.lazy 动态导入 Chart 组件
const Chart = React.lazy(() => import('./components/Chart'));

// 3. 创建一个加载中的占位符组件
const Loading = () => <div style={{ height: '400px', textAlign: 'center' }}>Loading Chart...</div>;

function App() {
  return (
    <>
      {/* ... */}
      <main>
        {/* ... */}
        {/* 4. 使用 Suspense 包裹懒加载组件 */}
        <Suspense fallback={<Loading />}>
          <Chart />
        </Suspense>
      </main>
      {/* ... */}
    </>
  );
}
```
*   **[➡️ 查看本阶段的 App.tsx](./app/src/App.tsx)**

**b. 验证结果**:

再次执行 `pnpm run build`，我们得到了最终的产物分析图：

![Bundle Visualizer Report after Code Splitting](./docs/bundle-visualizer-report-echart.jpg)

**“肿瘤”被成功切除！**

对比上一版报告，我们可以看到惊人的变化：
1.  **`echarts` 彻底消失**：`echarts` 及其依赖 `zrender` 已经从左侧红色的**主包 (`index-....js`)** 中完全消失。
2.  **主包体积锐减**：主包的体积**减少了近一半**，现在主要由 `react-dom` 构成。这意味着用户首次访问页面需要下载的初始 JS 大小减少了近一半！
3.  **出现新的异步块**: 右侧出现了一个全新的、巨大的**异步块 (`Chart-....js`)**。这正是 Vite 为 `Chart` 组件单独打包生成的文件。它只会在用户滚动到页面下方，React 尝试渲染 `<Chart />` 组件时才会被下载。

我们通过代码分割，成功地将非必要的、次屏的重度 JS 负载，从初始加载路径中彻底剥离了出去。

---

### ⚔️ 第三刀：探索图片自动化压缩

完成了对 JavaScript 的优化后，我们的下一个目标自然就落在了那些图片资源上，尤其是那张导致 LCP 灾难的 2.6MB 背景图。我们的目标是：在构建过程中，自动地、无感地压缩所有图片。

**a. 选择并配置工具**:

我们选择了社区较为流行的 `vite-plugin-image-optimizer` 插件。首先是安装：

```bash
pnpm add -D vite-plugin-image-optimizer sharp svgo
```
*   `sharp` 和 `svgo` 是该插件的底层依赖（peer dependencies），分别用于处理位图（jpg/png）和矢量图（svg）。

然后，我们在 `vite.config.ts` 中添加了相应的配置。起初我们尝试了 `quality: 80`，但发现效果不佳，于是我们进一步降低了图片质量的期望值，以换取更高的压缩率：

```typescript
// ... other imports
import { ViteImageOptimizer } from 'vite-plugin-image-optimizer';

export default defineConfig({
  plugins: [
    // ... other plugins
    ViteImageOptimizer({
      jpg: { quality: 60 }, // 采用更激进的压缩率
      jpeg: { quality: 60 },
      png: { quality: 80 },
    }),
  ],
});
```

**b. 验证结果与深度分析**:

在调整了压缩参数后，我们再次运行 `pnpm run build`，这次的结果非常具有启发性：

```bash
✨ [vite-plugin-image-optimizer] - optimized images successfully: 
dist/assets/project-2-thumb-DhSmh8ot.jpg   -58%    59.10 kB ⭢  25.41 kB
dist/assets/project-3-thumb-C8WU1rzk.jpg   -56%    71.20 kB ⭢  31.47 kB
dist/assets/project-1-thumb-COh5D9RS.jpg   -54%    77.71 kB ⭢  36.42 kB
dist/assets/project-4-thumb-AdqLktnf.jpg   -53%    67.64 kB ⭢  32.32 kB
dist/assets/hero-image-large-fSKy7Q_c.jpg  -10%    2685.01 kB ⭢  2419.09 kB
dist/vite.svg                              -9%     1.46 kB ⭢  1.33 kB

💰 total savings = 416.09kB/2962.12kB ≈ 14%
```

*   **好消息**: 插件对所有图片都起到了压缩作用！小图的压缩率超过了 50%，而我们最关心的 `hero-image-large.jpg` 也成功减少了 **10%**（约 266KB）的体积。
*   **坏消息**: 尽管有进步，这张背景图的体积依然高达 **2.4MB**，对于 Web 性能来说，这仍然是一个无法接受的“巨无霸”。

**c. 更有价值的教训**:

这次成功的参数调优，让我们学到了比“插件无效”更有价值的经验：
1.  **参数调优是关键**：自动化工具并非一劳永逸，我们需要根据实际效果不断调整其参数，在可接受的质量范围内，寻找最佳的压缩比。
2.  **认清工具的极限**：`vite-plugin-image-optimizer` 在“压缩”这个维度上已经尽力了。但它并不能解决所有问题，比如将图片转换为 WebP/AVIF 这样的现代格式，或者对图片进行裁剪和尺寸缩放。
3.  **瓶颈依然存在**：LCP 问题得到了缓解，但远未被解决。这再次证明，对于极限的性能瓶颈，我们需要从“构建”阶段之外寻找更强大的解决方案。

至此，我们完成了构建阶段的所有探索。我们不仅优化了 JS，还通过参数调优成功压缩了图片，并最终精准地定位了下一阶段的核心矛盾。

---

### ✨ 量化优化成果与本章总结

经过一系列构建优化（摇树优化、代码分割）以及对图片压缩参数的不断调整后，我们再次请出 Lighthouse，对应用进行最终的“期末考试”。

![Lighthouse Chapter 02 Report](./docs/lighthouse-chapter02-report.jpg)

我们将最终的测试结果与第一章的“性能基准”进行一次详细的对比分析：

| Metric | **第一章 (基准)** | **第二章 (构建优化后)** | **变化 & 解读** |
| :--- | :--- | :--- | :--- |
| **Performance Score** | 54 / 100 | **58 / 100** | 🟢 **小幅提升** |
| **FCP (首次内容绘制)** | 7.9 s (🔴) | **2.1 s (🟢)** | 🏆 **巨大成功！** FCP 首次进入了“优秀”的绿色区间！ |
| **LCP (最大内容绘制)** | 22.9 s (🔴) | **21.2 s (🔴)** | ⚪ **依然是核心瓶颈**，自动化压缩对此收效甚微。 |
| **TBT (总阻塞时间)** | 210 ms (🟢) | **530 ms (🟠)** | 🟠 **略有增加**，但仍在可接受范围。 |

---

#### **专家级解读：我们赢在哪里，瓶颈又在哪？**

1.  **🏆 决定性的胜利：FCP 降低了 73%！**
    *   这是本章**最重要的成果**。FCP 从灾难性的 7.9 秒优化到了优秀的 2.1 秒。这完全归功于我们对 JavaScript 的“外科手术”：通过代码分割剥离 `ECharts`、通过摇树优化移除多余的 `lodash` 代码，我们极大地**减小了初始渲染所需的 JS 主包体积**。这意味着浏览器能更快地下载、解析并执行核心代码，从而将页面内容以最快速度呈现给用户。

2.  **🐘 房间里的大象：LCP 依然是性能的“阿喀琉斯之踵”**
    *   LCP 依然高达 21.2 秒，这是总分无法大幅提升的根本原因。这个数据给了我们一个至关重要的教训：**自动化的构建插件有其能力边界**。对于一张本身就很大的图片，`vite-plugin-image-optimizer` 无法在保持可接受画质的前提下，创造奇迹。它更擅长处理那些“未经优化”的普通图片，而不是极限压缩。**LCP 问题，已经超出了“构建”阶段能解决的范畴，它的答案在“交付”阶段。**

3.  **💡 有趣的权衡：TBT 的小幅增加**
    *   TBT 从 210ms 增加到 530ms，这很可能是我们代码分割带来的“副作用”。我们将 `ECharts` 的加载推迟到了页面渲染后，当它开始下载并执行时，会在主线程上产生新的计算任务，从而可能增加了总阻塞时间。这是一个典型的**性能优化权衡（Trade-off）**：我们用“后续交互时可能的短暂阻塞”，换取了“首次渲染速度的巨大提升”。对于次屏内容来说，这笔交易是完全值得的。

#### **本章核心收获**

在本章中，我们作为“构建工程师”，出色地完成了任务：
*   我们学会了使用 `rollup-plugin-visualizer` 这样的专业工具来科学地度量和定位问题。
*   我们掌握了 Tree Shaking 和 Code Splitting 这两大现代前端必备的 JS 优化技能。
*   我们摸清了自动化图片压缩工具的能力和边界，并找到了当前应用最核心的性能瓶颈。

#### **下一步：迈向 Nginx**

我们已经将构建产物优化到了一个不错的水平。现在，是时候将目光从“构建”转向“部署与交付”了。如何将这些静态资源以最高效、最快速、最安全的方式送达用户浏览器？

这，就是我们下一章——**Nginx** 的舞台。在那里，我们将直面 LCP 这个最大的敌人！
