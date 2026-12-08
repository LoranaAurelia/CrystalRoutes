# CrystalRoutes · 桃枝矿路台

为 Hypixel SkyBlock 的 Crystal Hollows 挑选矿路。输入未开技能、未叠 Flowstate 的面板 Mining Speed 和装备配置，比较路线的矿量、占地、换站时间与预计收益，再逐站查看三维预览。

当前收录 **52 条单色宝石线、190 条混矿线和 12 条纯秘银线**。整个站点可以静态部署。选线、估值和多人配线均在浏览器中完成。

[下载 Lorana’s Mining Tweaks](https://github.com/LoranaAurelia/LoranaMiningTweaks/releases/latest) 后，在游戏中输入 `/loranamt profit`，从本地聊天打开已填行情的收益计算页。报价是生成链接时的快照。

## 怎么选线

- **按矿种选线**。先看容量能否撑到刷新，再比较占地、每跳矿量和各色比例。按需勾选 Flowstate III、满级 Professional 和 Gemzie。每条宝石线按有效矿速、技能、连锁和实际换站时间计算容量，同时展示零换站余缺。换站默认折合常态挖一格所需时间的 4 倍，设为 0 可按连续挖掘筛选。
- **收益计算**。填入 Flawless 税前卖价，选择常规或 Derpy 税率和 Bazaar Flipper 等级。留空或税后低于卖店价时采用 NPC 价。行情由玩家手填。
- **多人配线**。默认两人，点加号最多四人。汇总各自的 P1- 配置码，检查主环共矿、共用垫脚和双向挡路。如果有人超过可接受损失，先换线，再计算最少需要几个大厅。分享链接会包含队伍配置。
- **同厅选线**。有人已经在挖时，用六位路线码避开被占用的路线。可选散热点需单独核对。
- **预览与导入**。在三维预览里检查站位和传送方向。支持 Melody、Waypointer 和兼容自定义 CH 路线的 SCT 扩展，具体操作见站内导入说明。

实际大厅的结构可能覆盖矿物。收益是基于输入条件的相对估计，分厅建议未计入找厅与开线时间。建议先检查地图，再布置路线。

## 本地运行

在仓库根目录运行以下命令，然后打开 [本地首页](http://127.0.0.1:8000/)。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

无需安装前端依赖。也可以直接将静态文件部署到网站根目录或子目录。保留目录结构和文件名大小写。

## 更新已有站点

建议解压到空目录，核验后切换网站根目录。直接覆盖会残留已下架的预览和下载。若必须原地更新，先备份站点配置和自定义文件，将旧的 `preview/`、`downloads/`、`thumbs/` 整体移到站点目录之外，再解压完整包并刷新缓存。保留自有配置。

## 校验与打包

需要 Python 3.11 或更高版本。数值交叉检查另需 Node.js 18 或更高版本。

```sh
python tools/site.py check
python tools/site.py check --math
python tools/site.py pack CrystalRoutes.zip
```

打包会先校验资源，并生成以 `index.html` 为入口的部署包。已有同名文件时请选择新文件名。只部署包内文件即可。

## 从哪里读代码

| 入口 | 内容 |
| --- | --- |
| [capacity.js](capacity.js) | 技能覆盖、容量、按 tick 断点搜索矿速上限 |
| [index.html](index.html) · [app.js](app.js) | 选线界面、税后估值、配置码与多人求解器 `partySearch` |
| [cards.js](cards.js) · [style.css](style.css) | 矿量比例、预览卡片、页面状态与样式 |
| [duo.js](duo.js) · [lobby.js](lobby.js) | 路线码、冲突图和同厅地图 |
| [mithril.html](mithril.html) · [mithril.js](mithril.js) | 非 MF 纯秘银路线与容量模型 |
| [普通说明](algorithm.html) · [数学推导](math.html) | 使用方法、公式、边界、算例和证明 |
| [建库方法](construction.html) · [研究材料](construction-kit.zip) | 几何搜索、候选生成与终验的研究记录 |
| [复核包](audit-kit.zip) | 数值快照、命令行复算、多人穷举对照和版本校验值 |

仓库包含可直接部署的路线库快照。研究材料记录生成方法，完整重建矿图与全部候选还需要另行准备底图和离线搜索环境。改动计算公式时，请同步检查数学说明和复核包。

## 来源

- 矿物底图来自 [Campionnn/CleanCH · 1.20.1](https://github.com/Campionnn/CleanCH/tree/1.20.1)。仓库仅收录分析后的路线与相关预览数据，原始世界存档请从上游获取。
- 三维预览使用 Three.js，随附 [MIT 许可](assets/Three-LICENSE.txt)。
- 这是玩家制作的独立工具，与 Hypixel、Mojang 和各路点模组的开发者没有官方关联。
