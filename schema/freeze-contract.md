# Schema 冻结契约（小苗宝 PghdPal · 原发性生长激素缺乏症工作台）

- 冻结日期：2026-11-25
- 初始迁移文件：`schema/0001_initial.sql`
- `0001_initial.sql` SHA-256：`640d270e82279142b1330ecd2e3c9718a464ace6512dff5b284c9054831a4a92`

## 冻结红线
1. 严禁修改已落库的 `0001_initial.sql`；后续变更一律新增 `0002_*.sql` 迁移文件。
2. 全库 0 判读类列、0 分级/分期推算列、0 入选资格列；*ARSA*/*PSAP* 基因分型、头颅 MRI Loes 评分与 GMFC-MLD 仅存病历原话照录字段。
3. 私密字段 `is_private` 在看板摘要、复诊导出、AI 对话上下文三出口通过 `filterPublicRecords()` 强制过滤。
