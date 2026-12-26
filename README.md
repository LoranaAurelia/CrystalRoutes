# CrystalRoutes · 桃枝矿路台

[在线选线](https://skb-mining-route.xuetao.host/) · [玩家说明](algorithm.html) · [搜索与验证](math.html) · [路线对照表](comparison.csv)

CH48 扩展版收录 1,706 条 Crystal Hollows 闭环，包括 1,509 条 MF 混矿、182 条单矿宝石和 15 条非 MF 纯秘银。保留首版 CH48 的 1,110 个短码。[增量路点包](downloads/CH48-Additions.zip) 含本轮新增的 596 条路线。

## 选线与导入

- 输入常态面板矿速，按装备和技能筛选，也可以填入各矿种的 Bazaar 价格计算收益。多人配线支持 2–4 人。
- MF 以脚部 Y ≤ 64 判定，垫脚方块最高 Y=63。跨界采矿允许矿格在 MF 外。旧链接和旧 P2 码中的高度选项已停用。
- 点击路线卡片可以预览站位、矿格和下一跳。支持 [LMT](https://github.com/LoranaAurelia/LoranaMiningTweaks/releases/latest)、Melody、SCT 和 Waypointer。LMT 从 `duo-data.js` 解析短码，再读取 `downloads/<ID>.zip`。
- [路线清单](downloads/routes.csv) 与 [统计摘要](catalog-info.json) 提供复核数据。面积最小、跳数最少和示例收益最高分别比较，可能来自不同的路线。搜索只对已验证的有限候选作比较，实际使用前仍需检查大厅结构。

## 校验和部署

使用 Python 3.11 或更新版本。附加计算测试需要 Node.js 18 或更新版本。

```sh
python tools/site.py check --math
python tools/site.py pack CrystalRoutes-CH48.zip
```

压缩包内的 `index.html` 位于根目录。建议在空目录解压，再切换站点根目录，避免残留旧路线。预览依赖 `assets/` 下的场景文件，部署时保留目录结构。

`capacity.js` 计算浮动 tick、刷新余量和预估收益。`ch48.js` 载入路线表并处理推荐条件。`app.js` 负责选线和多人配置。`lobby48.js` 提供同厅冲突明细。旧的 CH37 离线工具仅供研究历史版本，当前校验和打包无需原始地图或求解环境。
