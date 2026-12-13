# CrystalRoutes · 桃枝矿路台 CH37

一个用于 Crystal Hollows 的静态选线站。直接部署站点根目录，或用 Python 3.11 运行 `python tools/site.py pack CrystalRoutes-CH37.zip`。包内 index.html 位于根目录。为避免旧版脚本或已下架资源残留，请在空的新目录解压后切换站点根目录，保留原配置和旧版本以便回退。静态服务器需要允许 JS 和 WebP，建议开启 gzip 或 Brotli。

## 选线

新增 2,661 条 CH37 路线，保留 242 条历史宝石路线与 12 条秘银路线的码和链接。默认 CH37 整脉完整库还要求每个双目标 BP7 至少占 8%。在页面上可选计量完整或历史 MF 路线。路线包中含 Melody、SCT、Waypointer 和逐矿瞄点。在线预览使用原缩写 ID，发布文件名加上矿种以支持 LMT 的筛选。LMT 通过已部署的 duo-data.js 与 downloads/ 解析六位码。

页面计算采用浮动 tick。常态显示无天气，压力余量计满增强落石和 Front Loaded，已解锁 Sky Mall 统一减冷却 20%。默认按实际换站平均回访。可选离线回放复核。5% 收益让利保留 3% 基线的溢价目标 BP7、水平面积和 H 上限。详见 [玩家说明](algorithm.html)、[数学推导](math.html)与[离线搜索](construction.html)。

## 论文与实验

[水晶矿路的搜索与验证](math.html) 是本版算法说明的主文档。直接编辑 math.html，复算台与选线页共用 capacity.js。示例路线的最小输入向量嵌在 vectors37 元素中，页面无需加载整份候选集。改库后同时核对图表、公开路线 ID、复算台和各节的数值断言。

- 运行 `node tools/check-paper37.cjs` 核对距离、样本、临界值、换站敏感性、单人推荐和多人穷举对照。测试从 app.js 提取相同函数，若重命名或拆分函数，需要更新入口标记。
- 在新目录中解开 audit-kit.zip，运行 `python witness37.py` 检查摘要、两份导出、触碰量以及不共矿证书。安装 NumPy 的环境还可以执行 `python replay-example37.py` 与 `cd research` 后的 `python audit.py`。不要传 Python 的 -O 参数。
- 更新公开复核包时，先用 `python tools/kit37.py CHSolver37目录 新归档路径` 查看清单，附加 `--write` 生成新文件。输入为本次冻结的 CH37-Research.zip、review37 和相关脚本。归档不含整份世界或玩家配置。用新包复验后再更新站点根目录的 audit-kit.zip，并再次执行全站检查。

## 维护

- 使用 `python tools/site.py check --math` 检查资源、2,661 个新导出、冲突索引和数值。数值测试使用 Node.js 18 或更新版本。计算复核包可解压后运行 `node check37.cjs`。
- capacity.js 实现统一的矿速、余量和收益计算。ch37.js 负责选线保护与目录。app.js 负责价格、多人组合和交互。settings37.js 与 settings37.css 管理响应式配置。ore37.js 按需加载体素。lobby-detail37.js 将计量格和主平台干扰解码为同厅对照。
- tools/build37.py、assets37.py 和 views37.py 是一次性的离线生成脚本，重建需要同级求解器档案、原始体素缓存以及 Waypointer 的编码产物。已生成的目录和资源都直接随站点分发，部署与校验不依赖生成环境。
- 分享的 P2 玩家码包含库与筛选设置。P1 旧码按历史库解码。公开路线和程序都不连接游戏或自动操控角色。
