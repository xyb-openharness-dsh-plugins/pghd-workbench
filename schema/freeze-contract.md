# Schema 冻结契约（小苗宝 PghdPal · 原发性生长激素缺乏症 R3 #64）

- 冻结基线：`schema/0001_initial.sql`（与 `schema/schema.sql` 逐字节镜像）
- 当前 `0001_initial.sql` SHA-256：`469fa1e3780d2a4e4254f2258b0aac3956fab9c5f733d97db3c31ffc296a3d71`
- 表总数：25 张业务表（不含 `schema_migrations` 迁移账本表）

## 硬性契约
1. 已发布的 `0001_initial.sql` 只冻不改；后续演进一律新增 `0002_*.sql` 并同步 `schema.sql`。
2. 全库 0 主观判断类列、0 综合严重度推算列、0 入选资格列；`GH1` / `GHRHR` / `PROP1` / `POU1F1` 基因报告、垂体增强 MRI 与双药物 GH 激发试验峰值基线仅存病历原话照录字段。
3. 9 大分组 24 项核心指标（含 `INJECTION_SITE_LIPOATROPHY_GRADE` / `BONE_AGE_MATURATION_GRADE` / `PITUITARY_AXIS_SCREEN_GRADE` 3 项 `chartMode: 'dots'` 离散散点）统一在 `metric_defs` 与 `lab_results` 中按客观测量值与报告自带参考区间登记。
4. 私密记录三出口（看板摘要 / 复诊导出 / AI 对话上下文）共用 `lib/privacy.mjs` 的 `filterPublicRecords()` 强制过滤 `is_private = 1`。
