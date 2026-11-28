# 小苗宝 PghdPal · 原发性生长激素缺乏症（PGHD）家长代记工作台

> 罕见病 R3 #64 · Issue #157 续建 ｜ `API_PREFIX = 'pghd'` ｜ `PLUGIN_ID = 'pghd-main'` ｜ `DB_FILE = 'pghd_workbench.sqlite'`

面向原发性生长激素缺乏症（Primary Growth Hormone Deficiency，PGHD；罕见病目录 R3 #64）患儿家长的本机优先个人健康工作台。坚持**家长代记视角**与**只记录事实、不替代医生判断**的三层信息边界，覆盖：
- **`GH1` / `GHRHR` / `PROP1` / `POU1F1` 基因与垂体 MRI 档案**：原样抄录基因检测报告位点、遗传方式及垂体 MRI 影像所见（垂体前叶高度、垂体柄阻断综合征 PSIS 等）；
- **双药物 GH 激发试验峰值 `<10 μg/L` 基线**：结构化归档两种不同作用机制激发药物的采血时间点与 GH 峰值；
- **rhGH 每日 / PEG-rhGH 每周皮下注射轮换与漏针**：照处方抄录剂量，逐日/逐周打卡注射部位轮换（脐周四象限/大腿/上臂/臀部）、漏针天数与局部脂肪萎缩/硬结观察；
- **年化生长速率 GV（cm/year）与身高 SDS**：区分 2 岁前卧位身长与 2 岁后站位身高，追踪 Height SDS 与追赶生长速率；
- **血清 IGF-1 SDS 与 IGFBP-3 安全靶窗**：动态监测 `IGF-1 SDS`（安全靶窗 `0 ~ +2.0 SD`），超靶窗自动标记提示复诊由内分泌医生评估；
- **左手腕骨龄（BA-CA）与甲状腺/皮质醇/血糖联合随访**：同步追踪 `BA - CA`、FT4/TSH、晨 8:00 皮质醇、空腹血糖/HbA1c，警惕股骨头骨骺滑脱（SCFE）与中枢性多轴功能减退。

## 原型与生产架构

- **HTML 交互原型（G1/G2 遗产保留）**：`prototypes/v0.1/` 保留风格令牌与疾病概要四段同源模块规范（`docs/36-DISEASE-PRIMER.md`）。
- **生产工作台规格（M1–M7）**：见 [医学与工程规格 G1-SPEC.md](docs/G1-SPEC.md)、[开发规划 DEV-PLAN.md](docs/DEV-PLAN.md)、[需求 BRIEF.md](docs/BRIEF.md)、[规格 SPEC.md](docs/SPEC.md) 与 [数据契约 SCHEMA.md](docs/SCHEMA.md)；先读 [AGENTS.md](AGENTS.md)。
- **核心数据规模**：25 张 SQLite 表（0 主观判断列）、9 大指标分组共 24 项指标（含 `INJECTION_SITE_LIPOATROPHY_GRADE`、`BONE_AGE_MATURATION_GRADE`、`PITUITARY_AXIS_SCREEN_GRADE` 3 项离散散点 `chartMode: 'dots'`），内置双患儿家长代记 Demo 画像：**林小苗**（6 岁 2 个月 · `GH1` · 每日 rhGH 水剂）与 **张小树**（9 岁 8 个月 · `PROP1`/PSIS · 每周 PEG-rhGH + 多轴替代）。

## 开发顺序

先共创 SPEC 和候选数据关系，再交付 HTML 交互工作台；由用户确认对应版本/模块后，复核 SCHEMA/API 并实现生产功能。确认记录见 `docs/PROTOTYPE-REVIEW.md`；模型不依赖前端 Tab/流程。

## 当前能力

- 完整的 DSH 工作台注册（`pghd-main`）、`/pghd` 与 `/api/pghd/*` 业务路由、标准/大字与三套主题切换。
- 已明确选择布局：`business-first`（使用 `customFrame`）。需要 AI 协助时按官方合同接入原生 `conversation` 和会话管理。
- 25 张 SQLite 表（0 主观判断列）、9 组 24 项指标卡与一图秀多指标时间轴、双患儿家长代记 Demo 画像及临床试验粗筛。

## 开发与本地验收

需要 Node.js 22+、Git、包管理器和可用 DSH Desktop；采用 SQLite 时另核验 `node:sqlite` 版本条件。

```bash
npm install
npm test
npm run check
npm run pack:check
npm pack
```

`npm run check` 首两项为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`（前端语法与未定义 CSS 类双门禁）。交付/装机前必须通过 `npm test`（16/16）、`npm run check`（25/25）及 `npm run release:check`，并完成实渲截图视觉审阅。

感谢小x宝社区、DataElement 社区，以及 sam / hhx / 繁华的 ❤️ 贡献。

初始化来源记录见 `.dsh-wb-starter.json`。CLI 用法见 [docs/CLI-GIT.md](docs/CLI-GIT.md)。
