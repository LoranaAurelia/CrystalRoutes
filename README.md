# CrystalRoutes · 静态站源码

这个分支维护模板、游戏参数、说明文档和路线源数据。Python 在发布前生成静态站。浏览器继续本地计算收益、筛选矿线和分配多人路线，服务器只需提供文件。

## 从干净的工作区构建

使用 64 位 Python 3.11。建议创建单独的虚拟环境。

```sh
python -m pip install -r requirements.txt
python build.py --plan
python build.py --zip CrystalRoutes.zip
python tools/site.py check
python -m unittest discover -s tests
```

将 `dist/` 中的内容或 ZIP 解压到新目录，切换站点根目录即可。已有输出会受保护。再次构建可以使用 `python build.py --output output-review --zip review.zip`，校验时执行 `python tools/site.py --root output-review check`。部署不依赖 Python、PHP、Node 或数据库。

## 维护入口

| 要改的内容 | 源文件 |
|---|---|
| 选线页和弹窗 | `templates/index/` |
| 全部路线的三维预览 | `templates/preview.html`、`frontend/scene37.js` |
| 卡片、筛选、收益、多人配线 | `frontend/app/`，由 `frontend/app.js` 指定装配顺序 |
| 样式 | `frontend/styles/` 和 `frontend/*.css` |
| 宝石参数、天气、冷却、NPC 价格 | `mechanics/mining.toml` |
| 玩家指南、属性与数学章节 | `docs/*.md` |
| 单条路线 | `routes/<六位码>/route.toml` 和 `survey.json.gz` |
| 发布时保留的论文 PDF、历史对照表、第三方资源 | `public/` |

模板使用 Jinja2，变量用 `@{ name }@`，指令使用 `{% ... %}`。前端分段在编译时合并，仍按旧路径输出。修改加载顺序前要验证各段共享的状态。说明文档使用 `## 标题 {#稳定锚点}` 分节，自动生成编号和目录，支持 Markdown 链接和原有 HTML 公式块。保留已分享的锚点。数学文档同时生成 math.html 和 construction.html。

## 添加路线

短码来自目录名，十位 ID、区域、矿组、站序与展示顺序在 TOML 中。不能按数组下标重新分配短码。参考 [G36I7H](routes/G36I7H/route.toml)。红黄绿橙蓝紫分别编码为 R、T、J、A、S、V。纯秘银为 M。

求解器可直接写这两个文件，也可把已验证的 CH48 单线包、同名体素 JS 和回放 JSON 交给导入器。JSON 是求解器按装备档位输出的完整 timing 对象，每档含 solo 和 pair 的 12 批 mins，保留原始批次结果。非 MF 不需要 timing，纯秘银需指定 `--goal`，少跳版另加 `--fast`。

```sh
python tools/import_route.py /path/route.zip /path/scene.js --timing /path/timing.json
python tools/import_route.py /path/route.zip /path/scene.js --timing /path/timing.json --write
```

第一次只打印计划。导入器拒绝覆盖旧目录或复用 ID。发布前检查新矿线，确认 `addition` 标记符合增量包的批次范围。移除路线时也要同步审阅历史对照表里的短码。

体素、逐矿瞄点、Waypointer 编码和回放属于离线求解证据。改动垫脚后需要同步更新证据。编译器检查绑定关系、手长、传送距离和站点新增量，从逐矿数据推导矿量、体积、占地、接触指数、导入格式和跨线冲突。站内挖掘顺序与地图遮挡的完整几何证明、历史整脉验证和游戏模拟在求解器中完成。Waypointer 使用原编码器的产物，构建时原样封装。

## 游戏机制更新

改 NPC 价可直接重建。修改几何或挖速模型会触发证据版本检查，防止使用旧回放误标。重新运行相应求解与回放后，核对所有受影响的路线和说明示例，再将模型指纹更新到 `mechanics/verified.toml`。不要仅修改指纹跳过验证。历史 PDF 和 comparison.csv 是 CH48 快照，不随价格调整而改写。

## 自动化

- 向 `source` 提交或发起 PR 后，Actions 负责编译、资源校验、Python 测试和浏览器回归，生成可下载的静态部署包。
- `main` 保留当前部署目录，兼容 LMT 的 GitHub 原始文件地址。工作流不会自动改写 main。更新自有服务器时取用构建产物。要让 GitHub 备用下载源也提供新路线，需将同一份静态产物同步到 main。
- 如使用 GitHub Pages，先在仓库中选择 GitHub Actions 作为 Pages 来源，允许 source 部署，再将仓库变量 `CRYSTAL_PAGES` 设为 `true`。默认不开启。
- 从源码提交创建 `site-v*` 标签时，构建通过后发布带 ZIP 的 GitHub Release。普通提交不创建 Release。

## 复验

迁移前后可运行 `python tests/parity.py 旧站目录 新站目录`。本地需要 Playwright、Pillow 和 Chromium，使用系统 Chrome 时设置 `CHROME`。测试离线对照两种屏宽下的可见文字、视口像素及全部宝石路线在 7 组装备和 3 种换站成本下的周期与收益系数。预览样例绑定 CH48，淘汰该线后应换成两版都有的路线。

`python -m unittest discover -s tests` 包含小样本增删路线、文档、示例价及缓存损坏测试。缓存校验失败时停止发布，可将报错的缓存键目录单独移出 `.cache` 后重建到新目录。

外层部署 ZIP 使用固定时间和权限，同一环境下可直接比较冷、热构建 ZIP 的 SHA-256。这里的固定时间仅用于复现打包结果，不能用来判断发布时间。

`python build.py --baseline --output output-check` 对比迁移时 10,289 个文件的 SHA-256。仅用于重现 CH48 版本，后续正常新增路线或改文案会出现预期差异。旧包的 ZIP 日期保存在 `fixtures/archive-times.json.gz`。不同平台的压缩库版本可能影响 ZIP 字节。

浏览器测试使用 Python Playwright 和 Chrome。在安装 Playwright 后，将 `CHROME` 环境变量设为浏览器路径，执行 `python tests/ui48.py dist` 和 `python tests/interact48.py dist`。可选的 `python tools/site.py check --math` 使用 Node 执行额外的 JS 断言。

`.cache/` 按内容保存单线产物。仅改模板或文档时会复用全部矿线，重建目录、页面和批量包。垫脚集合变化会使所有旧的通道缓存失效，以便重新判断异线垫脚是否遮挡瞄点。缓存与构建目录均不纳入源码。
