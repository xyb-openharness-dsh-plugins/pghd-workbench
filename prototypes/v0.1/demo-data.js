/* 小苗宝 PghdPal · 原发性生长激素缺乏症（Primary Growth Hormone Deficiency，PGHD · 罕见病 R3 #64）演示数据（prototypes/v0.1 & SQLite 唯一同源种子）
 * 诚实声明：0 患者访谈 · 0 临床审核；以下双患儿家长代记档案均为贴合《86个罕见病病种诊疗指南（2025年版）》第64项、GRS 2019 共识与 PES 2016 指南的虚构合成示例。
 */
;(function (global) {
  'use strict'

  var TODAY = '2026-11-28'

  var METRIC_GROUPS = [
    { key: 'growth_velocity_sds', title: '1. 身高体重与年化生长速率' },
    { key: 'igf1_safety_window', title: '2. 血清 IGF-1 SDS 与 IGFBP-3 安全靶窗' },
    { key: 'gh_provocation_baseline', title: '3. 双药物 GH 激发试验基线' },
    { key: 'rhgh_adherence_site', title: '4. rhGH/PEG-rhGH 注射依从性与轮换' },
    { key: 'bone_age_epiphysis', title: '5. 左手腕骨龄（BA-CA）与骨骺随访' },
    { key: 'thyroid_adrenal_axis', title: '6. 甲状腺与肾上腺皮质多轴随访' },
    { key: 'glucose_metabolic_safety', title: '7. 糖代谢与胰岛素抵抗安全监测' },
    { key: 'bmi_body_composition', title: '8. 体重指数与营养体格' },
    { key: 'sleep_qol_caregiver', title: '9. 夜间睡眠与家长照护负担' }
  ]

  var METRIC_DEFS = [
    /* 组 1：身高体重与年化生长速率 */
    {
      key: 'HEIGHT_CM',
      title: '身高／身长（区分卧位身长与站位身高可比组）',
      shortTitle: '身高/身长',
      category: 'growth_velocity_sds',
      unit: 'cm',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6e46',
      ctcaeTerm: null,
      note: '2 岁前卧位量床测身长，2 岁后固定晨起时段靠墙三点贴合测站位身高；测量方式标注于每条记录，避免跨方式误算生长速度。'
    },
    {
      key: 'WEIGHT_KG',
      title: '体重（固定时段单衣测量）',
      shortTitle: '体重',
      category: 'growth_velocity_sds',
      unit: 'kg',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#099268',
      ctcaeTerm: null,
      note: '儿科内分泌门诊按体重公斤数核对 rhGH 或 PEG-rhGH 处方剂量范围（本台仅记录体重，不自动计算调量）。'
    },
    {
      key: 'HEIGHT_SDS',
      title: '年龄性别校正身高标准差积分（Height SDS）',
      shortTitle: '身高SDS',
      category: 'growth_velocity_sds',
      unit: 'SD',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1864ab',
      ctcaeTerm: 'Growth retardation',
      note: '正常儿童范围 -2.0 至 +2.0 SD；PGHD 确诊基线通常 <-2.0 SD（或低于同龄同性别第 3 百分位），照录自儿科内分泌门诊生长评估单。'
    },
    {
      key: 'GROWTH_VELOCITY_CM_YR',
      title: '年化生长速率（GV · 相邻测量间隔折算）',
      shortTitle: '年生长速率GV',
      category: 'growth_velocity_sds',
      unit: 'cm/year',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#0b7285',
      ctcaeTerm: null,
      note: 'PGHD 治疗前基线 GV 常 <4–5 cm/year；rhGH 治疗第 1 年追赶生长期常达 8–12 cm/year，第 2 年起逐步回归正常同龄速度。'
    },

    /* 组 2：血清 IGF-1 SDS 与 IGFBP-3 安全靶窗 */
    {
      key: 'IGF1_NG_ML',
      title: '血清胰岛素样生长因子-1（IGF-1）浓度',
      shortTitle: '血清IGF-1',
      category: 'igf1_safety_window',
      unit: 'ng/mL',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#1e5a8a',
      ctcaeTerm: null,
      note: '化学发光法测定血清 IGF-1 绝对浓度（参考区间随年龄与性别变化），需与同批号年龄性别校正 IGF-1 SDS 并列查阅。'
    },
    {
      key: 'IGF1_SDS',
      title: '血清 IGF-1 年龄性别校正标准差积分（IGF-1 SDS）',
      shortTitle: 'IGF-1 SDS',
      category: 'igf1_safety_window',
      unit: 'SD',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2b6cb0',
      ctcaeTerm: 'IGF-1 safety window',
      note: '指南推荐安全靶窗为 0 至 +2.0 SD；若持续 >+2.0 SD 提示需携带近 3 个月注射记录由主诊医生评估是否调整处方。'
    },
    {
      key: 'IGFBP3_UG_ML',
      title: '血清胰岛素样生长因子结合蛋白-3（IGFBP-3）',
      shortTitle: '血清IGFBP-3',
      category: 'igf1_safety_window',
      unit: 'μg/mL',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#553c9a',
      ctcaeTerm: null,
      note: '受营养状态影响较小（儿童常规参考区间约 2.2–5.8 μg/mL），与 IGF-1 联合用于基线评估与随访安全核对。'
    },

    /* 组 3：双药物 GH 激发试验基线 */
    {
      key: 'GH_PEAK_DRUG1',
      title: '第一激发药物（如精氨酸）GH 刺激峰值',
      shortTitle: '激发试验1峰值',
      category: 'gh_provocation_baseline',
      unit: 'μg/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#c05621',
      ctcaeTerm: 'GH provocation test',
      note: '住院或日间病房静脉精氨酸等激发试验 0/30/60/90/120 min 采血最高值；<10.0 μg/L 为诊断基线（<5.0 μg/L 为完全性缺乏）。'
    },
    {
      key: 'GH_PEAK_DRUG2',
      title: '第二激发药物（如可乐定 / 左旋多巴 / ITT）GH 刺激峰值',
      shortTitle: '激发试验2峰值',
      category: 'gh_provocation_baseline',
      unit: 'μg/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#b7791f',
      ctcaeTerm: 'GH provocation test',
      note: '第二种不同作用机制药物激发试验 GH 最高峰值；指南要求两种药物峰值均 <10.0 μg/L 方支持 GHD 诊断基线。'
    },

    /* 组 4：rhGH/PEG-rhGH 注射依从性与轮换 */
    {
      key: 'RHGH_ADHERENCE_PCT',
      title: '生长激素（每日 rhGH / 每周 PEG-rhGH）注射依从率',
      shortTitle: '注射依从率',
      category: 'rhgh_adherence_site',
      unit: '%',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2f855a',
      ctcaeTerm: null,
      note: '家长代记周期内按处方完成皮下注射的比例（%）；依从率 ≥90% 与第一年追赶生长速率显著相关。'
    },
    {
      key: 'MISSED_DOSE_DAYS',
      title: '近 30 天漏针天数（家长居家打卡统计）',
      shortTitle: '月漏针天数',
      category: 'rhgh_adherence_site',
      unit: '天/月',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#d69e2e',
      ctcaeTerm: null,
      note: '客观记录因发热停针、外出漏带冷链包或患儿抗拒导致的漏针天数；严禁在次日自行双倍补打。'
    },
    {
      key: 'INJECTION_SITE_LIPOATROPHY_GRADE',
      title: '注射部位脂肪萎缩与硬结轮换观察分级（0–3 级）',
      shortTitle: '注射部位分级',
      category: 'rhgh_adherence_site',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#0f766e',
      ctcaeTerm: 'Injection site reaction',
      note: '离散散点（0–3 级）：0=皮肤完好轮换规范 · 1=偶有针眼轻度红斑压痛 · 2=局部小硬结或轻度脂肪萎缩需避开该象限 · 3=明显脂肪萎缩凹陷或持续红肿。'
    },

    /* 组 5：左手腕骨龄（BA-CA）与骨骺随访 */
    {
      key: 'BONE_AGE_YEARS',
      title: '左手腕正位 X 线骨龄（BA · GP 图谱 / TW3 / 中华 05）',
      shortTitle: '左手腕骨龄BA',
      category: 'bone_age_epiphysis',
      unit: '岁',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#6b4c9a',
      ctcaeTerm: null,
      note: '每 6–12 个月复查左手及腕关节正位 X 线片，由放射科或儿科内分泌医生按同一判读标准（如 GP 图谱或 TW3）抄录。'
    },
    {
      key: 'BA_MINUS_CA_YEARS',
      title: '骨龄与生活年龄差值（BA - CA）',
      shortTitle: '骨龄差值BA-CA',
      category: 'bone_age_epiphysis',
      unit: '年',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#805ad5',
      ctcaeTerm: 'Delayed bone age',
      note: 'PGHD 基线骨龄常落后生活年龄 1.5–3.0 年（负值）；随访中观察骨龄是否温和追赶而不过度超前。'
    },
    {
      key: 'BONE_AGE_MATURATION_GRADE',
      title: '骨龄追赶与骨骺/髋膝关节警示分级（0–3 级）',
      shortTitle: '骨龄骨骺分级',
      category: 'bone_age_epiphysis',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#c53030',
      ctcaeTerm: 'Slipped capital femoral epiphysis screen',
      note: '离散散点（0–3 级）：0=骨龄落后稳定且无关节痛 · 1=骨龄正常追赶无不适 · 2=追赶偏快或偶发膝/髋生长痛 · 3=持续髋痛/膝痛/跛行（警惕股骨头骨骺滑脱 SCFE）。'
    },

    /* 组 6：甲状腺与肾上腺皮质多轴随访 */
    {
      key: 'FT4_PMOL_L',
      title: '血清游离甲状腺素（FT4 · 中枢性甲减随访项）',
      shortTitle: '游离甲状腺素FT4',
      category: 'thyroid_adrenal_axis',
      unit: 'pmol/L',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#2c5282',
      ctcaeTerm: 'Hypothyroidism',
      note: '常规参考区间约 12.0–22.0 pmol/L；rhGH 可加速外周 T4 向 T3 转化，随访中若 FT4 跌出下限需防范中枢性甲减影响生长速率。'
    },
    {
      key: 'TSH_MIU_L',
      title: '血清促甲状腺激素（TSH）',
      shortTitle: '促甲状腺激素TSH',
      category: 'thyroid_adrenal_axis',
      unit: 'mIU/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#3182ce',
      ctcaeTerm: null,
      note: '常规参考区间约 0.70–4.50 mIU/L；注意中枢性（垂体性）甲减时 TSH 可表现为正常或偏低，必须与 FT4 并列核对。'
    },
    {
      key: 'MORNING_CORTISOL_NMOL_L',
      title: '晨 8:00 空腹血清皮质醇（ACTH-肾上腺皮质轴随访项）',
      shortTitle: '晨8点皮质醇',
      category: 'thyroid_adrenal_axis',
      unit: 'nmol/L',
      decimals: 0,
      chartMode: 'curve',
      changeMode: 'pct',
      color: '#9c4221',
      ctcaeTerm: 'Adrenal insufficiency',
      note: '晨 8:00 参考区间约 138–635 nmol/L；PROP1/POU1F1 变异或垂体柄阻断（PSIS）患儿需严密监测皮质醇，防范发热应激下肾上腺危象。'
    },
    {
      key: 'PITUITARY_AXIS_SCREEN_GRADE',
      title: '垂体多轴联合随访与警示分级（0–3 级）',
      shortTitle: '垂体多轴分级',
      category: 'thyroid_adrenal_axis',
      unit: '级',
      decimals: 0,
      chartMode: 'dots',
      discrete: true,
      changeMode: 'abs',
      color: '#e53e3e',
      ctcaeTerm: 'Pituitary axis status',
      note: '离散散点（0–3 级）：0=单纯GH轴缺乏且甲功/皮质醇正常 · 1=单轴边缘偏低待复查 · 2=合并中枢性甲减/皮质醇替代中且稳定 · 3=持续头痛呕吐/视物重影或低血糖乏力红旗。'
    },

    /* 组 7：糖代谢与胰岛素抵抗安全监测 */
    {
      key: 'FASTING_GLUCOSE_MMOL_L',
      title: '空腹静脉血糖（FPG · rhGH 糖代谢安全随访项）',
      shortTitle: '空腹血糖FPG',
      category: 'glucose_metabolic_safety',
      unit: 'mmol/L',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#744210',
      ctcaeTerm: 'Hyperglycemia',
      note: '正常空腹血糖 3.90–6.10 mmol/L；生长激素具有拮抗胰岛素效应，每 3–6 个月随访空腹血糖与空腹胰岛素。'
    },
    {
      key: 'HBA1C_PCT',
      title: '糖化血红蛋白（HbA1c）',
      shortTitle: '糖化血红蛋白HbA1c',
      category: 'glucose_metabolic_safety',
      unit: '%',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#975a16',
      ctcaeTerm: null,
      note: '常规参考区间 4.0%–5.6%；客观反映近 8–12 周平均血糖水平，抄录自内分泌检验报告。'
    },

    /* 组 8：体重指数与营养体格 */
    {
      key: 'BMI_SDS',
      title: '体重指数年龄性别校正标准差积分（BMI SDS）',
      shortTitle: 'BMI SDS',
      category: 'bmi_body_composition',
      unit: 'SD',
      decimals: 2,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#2c7a7b',
      ctcaeTerm: null,
      note: '正常范围 -2.0 至 +2.0 SD；PGHD 患儿治疗前常伴腹型脂肪堆积，rhGH 治疗后体脂分布与肌肉量逐步改善。'
    },

    /* 组 9：夜间睡眠与家长照护负担 */
    {
      key: 'CHILD_SLEEP_HOURS',
      title: '患儿夜间连续睡眠时长（家长睡眠日记）',
      shortTitle: '患儿夜间睡眠',
      category: 'sleep_qol_caregiver',
      unit: '小时/夜',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#1a365d',
      ctcaeTerm: null,
      note: '学龄前与学龄期儿童建议 9.0–11.0 小时/夜（含规律早睡以配合生理性夜间睡眠节律）。'
    },
    {
      key: 'PARENT_CARE_BURDEN_SCORE',
      title: '代记家长注射与复诊照护负荷评分（0–10 分）',
      shortTitle: '家长照护负荷',
      category: 'sleep_qol_caregiver',
      unit: '分',
      decimals: 1,
      chartMode: 'curve',
      changeMode: 'abs',
      color: '#4a5568',
      ctcaeTerm: null,
      note: '0–10 分记录代记家长（林妈妈/张爸爸）睡前哄娃注射、冷链携带及多轴复诊的日常精力负荷事实。'
    }
  ]

  var TRIAL_SAMPLES = [
    {
      nctId: 'NCT02781727',
      recordId: 'CTGOV:NCT02781727',
      title: '每周一次长效生长激素隆培促生长素（Lonapegsomatropin / ACP-001）对比每日 rhGH 治疗青春期前儿童生长激素缺乏症（GHD）的 III 期随机对照研究（heiGHt）',
      fullTitle: 'A Phase 3, Randomized, Open-Label, Active-Controlled, Parallel-Group Trial Investigating the Efficacy, Safety, and Tolerability of Weekly TransCon hGH Compared to Daily Genotropin in Pre-Pubertal Children With Growth Hormone Deficiency (heiGHt)',
      conditions: ['Pediatric Growth Hormone Deficiency (PGHD)', 'Primary Growth Hormone Deficiency', 'Pituitary Dwarfism'],
      interventions: ['Lonapegsomatropin (TransCon hGH) 0.24 mg hGH/kg/week SC', 'Daily Somatropin 0.034 mg/kg/day SC'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: false,
      healthyVolunteers: false,
      isPghdSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT02781727'
    },
    {
      nctId: 'NCT03811535',
      recordId: 'CTGOV:NCT03811535',
      title: '每周一次索马帕西坦（Somapacitan / NNC0195-0092）对比每日生长激素治疗儿童原发性生长激素缺乏症（GHD）的全球 III 期多中心研究（REAL 4）',
      fullTitle: 'A Multi-National, Randomised, Parallel Group, Active-Controlled Trial Comparing the Efficacy and Safety of Once-Weekly Somapacitan With Daily Norditropin in Children With Growth Hormone Deficiency (REAL 4)',
      conditions: ['Growth Hormone Deficiency in Children', 'Primary Growth Hormone Deficiency (PGHD)'],
      interventions: ['Somapacitan 0.16 mg/kg/week SC', 'Daily Somatropin 0.034 mg/kg/day SC'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isPghdSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT03811535'
    },
    {
      nctId: 'NCT02968004',
      recordId: 'CTGOV:NCT02968004',
      title: '每周一次索马特罗（Somatrogon / MOD-4023）对比每日基因重组人生长激素治疗儿童生长激素缺乏症（GHD）的 III 期随机对照研究',
      fullTitle: 'A Phase 3, Open-Label, Randomized, Multicenter, 12-Month, Efficacy and Safety Study of Weekly MOD-4023 Compared to Daily Genotropin in Pre-Pubertal Children With Growth Hormone Deficiency',
      conditions: ['Pediatric Growth Hormone Deficiency', 'Isolated GHD', 'Multiple Pituitary Hormone Deficiency'],
      interventions: ['Somatrogon 0.66 mg/kg/week SC', 'Somatropin 0.034 mg/kg/day SC'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE3',
      overallStatus: 'COMPLETED（登记状态，未核实）',
      hasChinaSite: false,
      healthyVolunteers: false,
      isPghdSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT02968004'
    },
    {
      nctId: 'NCT04910815',
      recordId: 'CTGOV:NCT04910815',
      title: '中国儿童原发性生长激素缺乏症（PGHD）聚乙二醇重组人生长激素（PEG-rhGH）每周注射与每日 rhGH 长期真实世界生长追赶与安全性多中心登记队列',
      fullTitle: 'A Multicenter, Prospective, Observational Real-World Registry Study of Weekly Pegylated Recombinant Human Growth Hormone (PEG-rhGH) and Daily rhGH in Chinese Children With Primary Growth Hormone Deficiency',
      conditions: ['Primary Growth Hormone Deficiency (PGHD)', 'GH1 / PROP1 / Pituitary Stalk Interruption Syndrome (PSIS)'],
      interventions: ['Weekly PEG-rhGH 0.2 mg/kg/week SC', 'Daily rhGH Aqueous / Lyophilized SC'],
      studyType: 'OBSERVATIONAL',
      phase: 'REGISTRY',
      overallStatus: 'RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isPghdSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT04910815'
    },
    {
      nctId: 'NCT05348291',
      recordId: 'CTGOV:NCT05348291',
      title: '儿童重度孤立性生长激素缺乏症（IGHD）与多垂体激素缺乏症（MPHD）基因分型（GH1/GHRHR/PROP1/POU1F1）、垂体 MRI 表型与成年身高结局自然史队列',
      fullTitle: 'Genotype-Phenotype Correlation, Pituitary MRI Morphology, and Long-Term Growth Outcomes in Pediatric Isolated Growth Hormone Deficiency and Combined Pituitary Hormone Deficiency',
      conditions: ['Isolated Growth Hormone Deficiency (IGHD)', 'Combined Pituitary Hormone Deficiency (CPHD / MPHD)', 'Pituitary Stalk Interruption Syndrome'],
      interventions: ['Genetic Sequencing (GH1/GHRHR/PROP1/POU1F1) and Longitudinal Endocrine Follow-up'],
      studyType: 'OBSERVATIONAL',
      phase: 'PROSPECTIVE',
      overallStatus: 'RECRUITING（登记状态，未核实）',
      hasChinaSite: true,
      healthyVolunteers: false,
      isPghdSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT05348291'
    },
    {
      nctId: 'NCT05128903',
      recordId: 'CTGOV:NCT05128903',
      title: '口服小分子生长激素促泌素伊布莫仑（Ibutamoren / LUM-201）治疗部分性儿童生长激素缺乏症（pGHD）的 IIb 期剂量探索研究（OraGrowtH210）',
      fullTitle: 'A Phase 2b, Multicenter, Randomized, Open-Label Trial of Oral LUM-201 in Pediatric Subjects With Moderate/Partial Idiopathic Growth Hormone Deficiency (OraGrowtH210)',
      conditions: ['Partial Pediatric Growth Hormone Deficiency', 'Idiopathic Growth Hormone Deficiency'],
      interventions: ['Oral LUM-201 (Ibutamoren) QD', 'Daily Subcutaneous Somatropin'],
      studyType: 'INTERVENTIONAL',
      phase: 'PHASE2',
      overallStatus: 'ACTIVE_NOT_RECRUITING（登记状态，未核实）',
      hasChinaSite: false,
      healthyVolunteers: false,
      isPghdSpecific: true,
      url: 'https://clinicaltrials.gov/study/NCT05128903'
    }
  ]

  var profiles = [
    /* ==================== 画像 A：林小苗 ==================== */
    {
      id: 'profile-a',
      name: '林小苗',
      ageYears: 6,
      isDemo: true,
      tag: '6岁2个月 · GH1 17q23.3 杂合剪接变异（IGHD II型）· 每日睡前短效rhGH水剂 · 林妈妈代记',
      headline: '林妈妈代记：4岁8个月确诊孤立性生长激素缺乏症（GH1 杂合剪接变异 + 垂体前叶发育不良高径 2.6 mm，精氨酸/可乐定双药激发峰值 2.8 / 3.4 μg/L）；启动每日睡前短效 rhGH 水剂皮下注射轮换 18 个月，身高由 101.2 追赶至 114.6 cm，身高 SDS 由 -2.85 升至 -1.42 SD，年生长速率 GV 由基线 3.6 跃升至 10.8 并稳定于 9.0 cm/year，IGF-1 SDS 稳定于 +0.85 SD 安全靶窗内。',
      anchorDate: '2025-05-15',
      anchorLabel: '双药激发确诊与每日rhGH随访起点',
      actionPlan: '【儿科内分泌门诊医嘱原话照录】继续按当前处方剂量每晚睡前（21:00–21:30）皮下注射重组人生长激素注射液（水剂），严格在脐周四象限与双侧大腿前外侧之间逐日顺时针轮换注射点（避开既往硬结区），2–8℃ 冷链保存；如遇感冒高热 ≥38.5℃ 可暂停当晚注射并如实记录漏针天数，次日切勿双倍补打。每 3 个月复查晨起站位身高、体重、血清 IGF-1、IGFBP-3、FT4/TSH 及空腹血糖；每 6–12 个月复查左手腕正位骨龄片。如出现持续剧烈头痛伴呕吐/视物模糊或髋膝关节疼痛跛行，请立即停针并急诊就医。',
      dashKeys: ['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE'],
      pghdRecord: {
        specimenDate: '2025-05-15',
        geneSymbolText: 'GH1（17q23.3 · 孤立性生长激素缺乏症 IGHD II 型，OMIM #173100）',
        variantVerbatimText: '基因检测报告原文摘录：检出 GH1 基因第 3 内含子剪接供体位点杂合变异 c.291+1G>A（导致外显子 3 跳跃产生 17.5-kDa 异构体），按 ACMG 指南评级记录为致病性变异（家长照报告原文抄录，本台不重分类）。',
        inheritanceOriginText: '家系 Sanger 验证原文：母亲（身高 148.0 cm，幼年曾诊断生长激素缺乏）携带相同杂合变异，父亲未检出，符合常染色体显性遗传。',
        pituitaryMriText: '3.0T 垂体动态增强 MRI 原文（2025-05-10）：腺垂体（垂体前叶）形态偏小，正中矢状位最大高径 2.6 mm（同龄参考 >4.0 mm）；垂体柄居中连续、未见阻断，神经垂体 T1WI 高信号位于正常鞍内，未见 Rathke 囊肿或颅咽管瘤占位。',
        midParentalHeightText: '遗传靶身高（MPH）病历记录原文：父身高 171.0 cm，母身高 148.0 cm（携带 GH1 变异），按女童公式 (171+148-13)/2 计算遗传靶身高约 153.0 cm（±5 cm）。',
        caregiverProxyText: '代记主体：林妈妈（患儿母亲）每晚执行电子注射笔注射与部位轮换打卡；林爸爸负责每月固定晨起靠墙身高测量与医院冷链取药。',
        reportOrg: '国家儿童医学中心 · 儿科内分泌遗传代谢科',
        reportRef: 'PGHD-GEN-20250515-01',
        subtypeLabel: 'GH1 杂合剪接变异 · 孤立性 GHD II 型（林妈妈代记）'
      },
      ghProvocationTests: [
        {
          testedOn: '2025-05-08',
          timepointLabel: '确诊基线双药物 GH 激发试验（精氨酸 + 可乐定联合激发）',
          drug1Name: '盐酸精氨酸静脉滴注（0.5 g/kg，30 分钟滴完）',
          drug1PeakGhUgL: 2.80,
          drug1PeakMin: 60,
          drug2Name: '盐酸可乐定口服（4 μg/kg 空腹顿服）',
          drug2PeakGhUgL: 3.40,
          drug2PeakMin: 90,
          nadirGlucoseMmolL: 4.30,
          provocationNote: '激发试验报告原文：0 min GH 0.42 μg/L；精氨酸 30 min 1.65、60 min 2.80（峰值）、90 min 1.90、120 min 0.85 μg/L；可乐定 30 min 1.10、60 min 2.45、90 min 3.40（峰值）、120 min 1.50 μg/L。两种不同作用机制药物激发 GH 峰值均 <5.0 μg/L（均低于 10.0 μg/L 基线阈值）；试验期间血压平稳、无低血糖反应。',
          recorderOrg: '国家儿童医学中心 · 内分泌日间病房 + 林妈妈代记归档'
        }
      ],
      treatments: [
        {
          courseKind: 'daily_rhgh_aqueous',
          title: '重组人生长激素注射液（每日睡前短效水剂）',
          regimenText: '处方医嘱原文：2025-05-18 起每晚睡前皮下注射 1 次（电子隐针注射笔给药，按体重处方剂量约 0.033 mg/kg/d，具体刻度以每次门诊处方单为准）。',
          startDate: '2025-05-18',
          endDate: null,
          adherencePct: 97,
          missedDoseDays: 1,
          injectionSiteLipoatrophyGrade: 0,
          siteRotationNote: '第 3 个月（2025-08）曾因连续偏爱右侧脐周注射出现直径 8 mm 轻度皮下硬结（2 级）；经专科护士指导改用「脐周四象限 + 双大腿前外侧 6 区轮换表」并热敷避开该区后，2025-11 起皮肤完全平整恢复 0 级。',
          statusText: '在用中',
          org: '国家儿童医学中心 · 儿科内分泌科'
        },
        {
          courseKind: 'nutritional_calcium_vitd',
          title: '维生素 D3 滴剂 + 膳食钙与优质蛋白营养支持',
          regimenText: '营养与内分泌医嘱原文：每日补充维生素 D3 800 IU，保证每日 500 mL 纯牛奶与鸡蛋/鱼肉蛋白质摄入，配合每日跳绳/摸高运动 25 分钟。',
          startDate: '2025-05-18',
          endDate: null,
          adherencePct: 98,
          missedDoseDays: 0,
          injectionSiteLipoatrophyGrade: 0,
          siteRotationNote: '口服补充与夜间 21:30 入睡执行良好。',
          statusText: '在用中',
          org: '儿科内分泌与儿保门诊'
        }
      ],
      labs: [
        /* 2025-05-15（确诊基线 · 4岁8个月） */
        { metricKey: 'HEIGHT_CM', date: '2025-05-15', value: 101.2, unit: 'cm', carePhase: '确诊基线（站位身高）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2025-05-15', value: 15.20, unit: 'kg', carePhase: '确诊基线', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2025-05-15', value: -2.85, unit: 'SD', carePhase: '确诊基线', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2025-05-15', value: 3.6, unit: 'cm/year', carePhase: '治疗前1年年化GV', method: '门诊历史身高折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2025-05-15', value: 42.5, unit: 'ng/mL', carePhase: '确诊基线', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGF1_SDS', date: '2025-05-15', value: -1.95, unit: 'SD', carePhase: '确诊基线', method: '年龄性别校正SDS', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2025-05-15', value: 1.85, unit: 'μg/mL', carePhase: '确诊基线', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'GH_PEAK_DRUG1', date: '2025-05-15', value: 2.80, unit: 'μg/L', carePhase: '精氨酸激发峰值', method: '化学发光法', org: '内分泌日间病房' },
        { metricKey: 'GH_PEAK_DRUG2', date: '2025-05-15', value: 3.40, unit: 'μg/L', carePhase: '可乐定激发峰值', method: '化学发光法', org: '内分泌日间病房' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2025-05-15', value: 100, unit: '%', carePhase: '首周启动', method: '电子注射笔记录', org: '林妈妈代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2025-05-15', value: 0, unit: '天/月', carePhase: '首周启动', method: '注射日历', org: '林妈妈代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2025-05-15', value: 0, unit: '级', carePhase: '首周启动', method: '皮肤轮换检查', org: '林妈妈代记' },
        { metricKey: 'BONE_AGE_YEARS', date: '2025-05-15', value: 2.6, unit: '岁', carePhase: '确诊基线（CA 4.7岁）', method: '左手腕正位X线GP法', org: '放射科与内分泌科' },
        { metricKey: 'BA_MINUS_CA_YEARS', date: '2025-05-15', value: -2.1, unit: '年', carePhase: '确诊基线', method: 'BA-CA差值', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_MATURATION_GRADE', date: '2025-05-15', value: 0, unit: '级', carePhase: '确诊基线', method: '骨龄与关节评估', org: '儿科内分泌门诊' },
        { metricKey: 'FT4_PMOL_L', date: '2025-05-15', value: 15.8, unit: 'pmol/L', carePhase: '确诊基线', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'TSH_MIU_L', date: '2025-05-15', value: 2.15, unit: 'mIU/L', carePhase: '确诊基线', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2025-05-15', value: 312, unit: 'nmol/L', carePhase: '确诊基线', method: '晨8:00化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2025-05-15', value: 0, unit: '级', carePhase: '确诊基线', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2025-05-15', value: 4.52, unit: 'mmol/L', carePhase: '确诊基线', method: '己糖激酶法', org: '国家儿童医学中心检验科' },
        { metricKey: 'HBA1C_PCT', date: '2025-05-15', value: 4.9, unit: '%', carePhase: '确诊基线', method: 'HPLC法', org: '国家儿童医学中心检验科' },
        { metricKey: 'BMI_SDS', date: '2025-05-15', value: -0.35, unit: 'SD', carePhase: '确诊基线', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2025-05-15', value: 9.5, unit: '小时/夜', carePhase: '确诊基线', method: '家长睡眠日记', org: '林妈妈代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2025-05-15', value: 6.5, unit: '分', carePhase: '初学打针适应期', method: '家长照护自评', org: '林妈妈代记' },

        /* 2025-08-20（rhGH 满 3 个月 · 4岁11个月） */
        { metricKey: 'HEIGHT_CM', date: '2025-08-20', value: 104.0, unit: 'cm', carePhase: 'rhGH满3个月（站位身高）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2025-08-20', value: 16.10, unit: 'kg', carePhase: 'rhGH满3个月', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2025-08-20', value: -2.42, unit: 'SD', carePhase: 'rhGH满3个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2025-08-20', value: 10.8, unit: 'cm/year', carePhase: '首季快速追赶期', method: '3个月增量年化折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2025-08-20', value: 118.0, unit: 'ng/mL', carePhase: 'rhGH满3个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGF1_SDS', date: '2025-08-20', value: 0.35, unit: 'SD', carePhase: 'rhGH满3个月', method: '年龄性别校正SDS', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2025-08-20', value: 3.15, unit: 'μg/mL', carePhase: 'rhGH满3个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2025-08-20', value: 93, unit: '%', carePhase: 'rhGH满3个月', method: '电子注射笔记录', org: '林妈妈代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2025-08-20', value: 2, unit: '天/月', carePhase: 'rhGH满3个月', method: '注射日历', org: '林妈妈代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2025-08-20', value: 2, unit: '级', carePhase: '右脐周轻度硬结（已指导轮换）', method: '门诊专科护士触诊', org: '儿科内分泌门诊' },
        { metricKey: 'FT4_PMOL_L', date: '2025-08-20', value: 14.9, unit: 'pmol/L', carePhase: 'rhGH满3个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'TSH_MIU_L', date: '2025-08-20', value: 2.30, unit: 'mIU/L', carePhase: 'rhGH满3个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2025-08-20', value: 298, unit: 'nmol/L', carePhase: 'rhGH满3个月', method: '晨8:00化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2025-08-20', value: 0, unit: '级', carePhase: 'rhGH满3个月', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2025-08-20', value: 4.75, unit: 'mmol/L', carePhase: 'rhGH满3个月', method: '己糖激酶法', org: '国家儿童医学中心检验科' },
        { metricKey: 'HBA1C_PCT', date: '2025-08-20', value: 5.0, unit: '%', carePhase: 'rhGH满3个月', method: 'HPLC法', org: '国家儿童医学中心检验科' },
        { metricKey: 'BMI_SDS', date: '2025-08-20', value: -0.42, unit: 'SD', carePhase: 'rhGH满3个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2025-08-20', value: 10.0, unit: '小时/夜', carePhase: 'rhGH满3个月', method: '家长睡眠日记', org: '林妈妈代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2025-08-20', value: 4.5, unit: '分', carePhase: 'rhGH满3个月', method: '家长照护自评', org: '林妈妈代记' },

        /* 2026-02-18（rhGH 满 9 个月 · 5岁5个月） */
        { metricKey: 'HEIGHT_CM', date: '2026-02-18', value: 109.1, unit: 'cm', carePhase: 'rhGH满9个月（站位身高）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2026-02-18', value: 17.85, unit: 'kg', carePhase: 'rhGH满9个月', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2026-02-18', value: -1.96, unit: 'SD', carePhase: 'rhGH满9个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2026-02-18', value: 9.8, unit: 'cm/year', carePhase: 'rhGH满9个月', method: '半年增量年化折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2026-02-18', value: 146.0, unit: 'ng/mL', carePhase: 'rhGH满9个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGF1_SDS', date: '2026-02-18', value: 0.68, unit: 'SD', carePhase: 'rhGH满9个月', method: '年龄性别校正SDS', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2026-02-18', value: 3.58, unit: 'μg/mL', carePhase: 'rhGH满9个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2026-02-18', value: 97, unit: '%', carePhase: 'rhGH满9个月', method: '电子注射笔记录', org: '林妈妈代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2026-02-18', value: 1, unit: '天/月', carePhase: 'rhGH满9个月', method: '注射日历', org: '林妈妈代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2026-02-18', value: 0, unit: '级', carePhase: '6区轮换规范硬结消退', method: '门诊专科护士触诊', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_YEARS', date: '2026-02-18', value: 3.7, unit: '岁', carePhase: 'rhGH满9个月（CA 5.4岁）', method: '左手腕正位X线GP法', org: '放射科与内分泌科' },
        { metricKey: 'BA_MINUS_CA_YEARS', date: '2026-02-18', value: -1.7, unit: '年', carePhase: 'rhGH满9个月', method: 'BA-CA差值', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_MATURATION_GRADE', date: '2026-02-18', value: 1, unit: '级', carePhase: '骨龄温和追赶无不适', method: '骨龄与关节评估', org: '儿科内分泌门诊' },
        { metricKey: 'FT4_PMOL_L', date: '2026-02-18', value: 15.4, unit: 'pmol/L', carePhase: 'rhGH满9个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'TSH_MIU_L', date: '2026-02-18', value: 2.05, unit: 'mIU/L', carePhase: 'rhGH满9个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2026-02-18', value: 325, unit: 'nmol/L', carePhase: 'rhGH满9个月', method: '晨8:00化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2026-02-18', value: 0, unit: '级', carePhase: 'rhGH满9个月', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2026-02-18', value: 4.82, unit: 'mmol/L', carePhase: 'rhGH满9个月', method: '己糖激酶法', org: '国家儿童医学中心检验科' },
        { metricKey: 'HBA1C_PCT', date: '2026-02-18', value: 5.1, unit: '%', carePhase: 'rhGH满9个月', method: 'HPLC法', org: '国家儿童医学中心检验科' },
        { metricKey: 'BMI_SDS', date: '2026-02-18', value: -0.30, unit: 'SD', carePhase: 'rhGH满9个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2026-02-18', value: 10.0, unit: '小时/夜', carePhase: 'rhGH满9个月', method: '家长睡眠日记', org: '林妈妈代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2026-02-18', value: 3.0, unit: '分', carePhase: 'rhGH满9个月', method: '家长照护自评', org: '林妈妈代记' },

        /* 2026-11-20（rhGH 满 18 个月 · 6岁2个月） */
        { metricKey: 'HEIGHT_CM', date: '2026-11-20', value: 114.6, unit: 'cm', carePhase: 'rhGH满18个月（站位身高）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2026-11-20', value: 19.80, unit: 'kg', carePhase: 'rhGH满18个月', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2026-11-20', value: -1.42, unit: 'SD', carePhase: 'rhGH满18个月（进入正常同龄区间）', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2026-11-20', value: 9.0, unit: 'cm/year', carePhase: 'rhGH满18个月', method: '季度增量年化折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2026-11-20', value: 162.0, unit: 'ng/mL', carePhase: 'rhGH满18个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGF1_SDS', date: '2026-11-20', value: 0.85, unit: 'SD', carePhase: 'rhGH满18个月（0~+2.0靶窗内）', method: '年龄性别校正SDS', org: '国家儿童医学中心检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2026-11-20', value: 3.82, unit: 'μg/mL', carePhase: 'rhGH满18个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2026-11-20', value: 97, unit: '%', carePhase: 'rhGH满18个月', method: '电子注射笔记录', org: '林妈妈代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2026-11-20', value: 1, unit: '天/月', carePhase: 'rhGH满18个月', method: '注射日历', org: '林妈妈代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2026-11-20', value: 0, unit: '级', carePhase: '皮肤完好无硬结', method: '门诊专科护士触诊', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_YEARS', date: '2026-11-20', value: 4.8, unit: '岁', carePhase: 'rhGH满18个月（CA 6.2岁）', method: '左手腕正位X线GP法', org: '放射科与内分泌科' },
        { metricKey: 'BA_MINUS_CA_YEARS', date: '2026-11-20', value: -1.4, unit: '年', carePhase: 'rhGH满18个月', method: 'BA-CA差值', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_MATURATION_GRADE', date: '2026-11-20', value: 1, unit: '级', carePhase: '骨龄追赶比例协调', method: '骨龄与关节评估', org: '儿科内分泌门诊' },
        { metricKey: 'FT4_PMOL_L', date: '2026-11-20', value: 15.6, unit: 'pmol/L', carePhase: 'rhGH满18个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'TSH_MIU_L', date: '2026-11-20', value: 1.98, unit: 'mIU/L', carePhase: 'rhGH满18个月', method: '化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2026-11-20', value: 318, unit: 'nmol/L', carePhase: 'rhGH满18个月', method: '晨8:00化学发光法', org: '国家儿童医学中心检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2026-11-20', value: 0, unit: '级', carePhase: '单纯GH轴受累其余轴正常', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2026-11-20', value: 4.85, unit: 'mmol/L', carePhase: 'rhGH满18个月', method: '己糖激酶法', org: '国家儿童医学中心检验科' },
        { metricKey: 'HBA1C_PCT', date: '2026-11-20', value: 5.1, unit: '%', carePhase: 'rhGH满18个月', method: 'HPLC法', org: '国家儿童医学中心检验科' },
        { metricKey: 'BMI_SDS', date: '2026-11-20', value: -0.22, unit: 'SD', carePhase: 'rhGH满18个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2026-11-20', value: 10.2, unit: '小时/夜', carePhase: 'rhGH满18个月', method: '家长睡眠日记', org: '林妈妈代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2026-11-20', value: 2.5, unit: '分', carePhase: 'rhGH满18个月', method: '家长照护自评', org: '林妈妈代记' }
      ],
      growthAnthropometryLogs: [
        {
          measuredOn: '2022-03-10',
          heightMode: '卧位身长（2岁前独立可比组）',
          heightCm: 76.5,
          weightKg: 9.40,
          heightSds: -2.40,
          bmiSds: -0.30,
          growthVelocityCmYr: null,
          igf1PairedSds: null,
          measurementPostureNote: '1岁6个月儿保使用卧位量床测量身长（不与 2 岁后站位身高直接连线算 GV）；提示生长偏慢建议转儿科内分泌随访。',
          org: '社区儿保门诊（历史档案抄录）'
        },
        {
          measuredOn: '2025-05-15',
          heightMode: '站位身高（2岁后独立可比组）',
          heightCm: 101.2,
          weightKg: 15.20,
          heightSds: -2.85,
          bmiSds: -0.35,
          growthVelocityCmYr: 3.6,
          igf1PairedSds: -1.95,
          measurementPostureNote: '4岁8个月确诊基线：晨起脱鞋靠墙立位（脚跟、臀部、双肩胛三点贴墙，双眼平视），年生长速率仅 3.6 cm/year。',
          org: '国家儿童医学中心 · 儿科内分泌科'
        },
        {
          measuredOn: '2026-11-20',
          heightMode: '站位身高（2岁后独立可比组）',
          heightCm: 114.6,
          weightKg: 19.80,
          heightSds: -1.42,
          bmiSds: -0.22,
          growthVelocityCmYr: 9.0,
          igf1PairedSds: 0.85,
          measurementPostureNote: '6岁2个月满 18 个月随访：站位身高累计增长 13.4 cm，Height SDS 追赶 +1.43 SD 进入正常同龄区间（>-2.0 SD），同期 IGF-1 SDS +0.85 SD。',
          org: '国家儿童医学中心 · 儿科内分泌科'
        }
      ],
      boneAgeOrthoScreens: [
        {
          screenedOn: '2025-05-15',
          evalMethod: '左手腕正位 X 线（GP 图谱法 + 中华 05 标准）',
          boneAgeYears: 2.6,
          chronologicalAgeYears: 4.7,
          baMinusCaYears: -2.1,
          boneAgeMaturationGrade: 0,
          hipKneeScfeNote: '基线左手腕骨龄约 2 岁 7 个月，较生活年龄落后 2.1 年；双髋双膝活动自如，无步态异常或脊柱侧弯。',
          nextDueNote: 'rhGH 治疗每 6–12 个月复查左手腕正位骨龄片。',
          org: '国家儿童医学中心 · 放射科与儿科内分泌科'
        },
        {
          screenedOn: '2026-11-20',
          evalMethod: '左手腕正位 X 线（GP 图谱法 + 中华 05 标准）',
          boneAgeYears: 4.8,
          chronologicalAgeYears: 6.2,
          baMinusCaYears: -1.4,
          boneAgeMaturationGrade: 1,
          hipKneeScfeNote: '治疗 18 个月后骨龄约 4 岁 10 个月（BA-CA 为 -1.4 年），ΔBA/ΔCA 约 1.4，未见骨龄异常突进；双髋、双膝无疼痛，脊柱 Adams 前屈试验阴性（1 级）。',
          nextDueNote: '2027-05 复查左手腕骨龄片。',
          org: '国家儿童医学中心 · 放射科与儿科内分泌科'
        }
      ],
      pituitaryAxisScreens: [
        {
          screenedOn: '2026-11-20',
          ft4PmolL: 15.6,
          tshMiuL: 1.98,
          morningCortisolNmolL: 318,
          fastingGlucoseMmolL: 4.85,
          hba1cPct: 5.1,
          pituitaryAxisScreenGrade: 0,
          axisReplacementNote: '孤立性 GH1 变异（IGHD II 型），rhGH 治疗 18 个月期间历次游离甲状腺素 FT4、TSH、晨 8:00 皮质醇及空腹血糖/HbA1c 均保持正常范围（0 级），无需甲状腺素或氢化可的松替代。',
          nextDueNote: '2027-02 常规复查 IGF-1、甲功五项与空腹血糖。',
          org: '国家儿童医学中心 · 儿科内分泌科'
        }
      ],
      adverseEventLogs: [
        {
          loggedOn: '2025-08-20',
          eventCategory: 'site_reaction',
          igf1NgMl: 118.0,
          igf1Sds: 0.35,
          igfbp3UgMl: 3.15,
          iihHeadacheFlag: false,
          scfeHipPainFlag: false,
          eventVerbatimNote: '林妈妈代记：第 3 个月复诊时右侧脐旁 2 cm 处触及约 8 mm 轻度皮下硬结伴轻度脂肪变薄（2 级），无红肿热痛；无头痛呕吐（IIH 阴性）、无髋膝疼痛跛行（SCFE 阴性）。专科护士指导启用 6 区顺时针轮换表并暂停右脐周注射 6 周后硬结完全消退。',
          org: '儿科内分泌专科护理门诊'
        }
      ],
      meds: [
        { name: '重组人生长激素注射液（短效水剂 · 家长照处方抄录）', schedule: '每晚睡前（21:00–21:30）皮下注射 1 次（电子注射笔给药，按体重处方刻度，以处方为准）', since: '2025-05-18', note: 'rhGH 替代治疗 · 2–8℃ 冷藏避光保存 · 儿科内分泌科处方' },
        { name: '维生素 D3 滴剂（家长照处方抄录）', schedule: '每日随餐口服 800 IU（以处方为准）', since: '2025-05-18', note: '骨矿化与营养支持 · 儿科内分泌科处方' }
      ],
      visitPrep: [
        { kind: 'question', content: '小苗体重从 17.85 kg 增长到 19.80 kg，当前 IGF-1 SDS 为 +0.85 SD，本次门诊是否需要根据最新体重微调电子注射笔的每日处方刻度？', sourceRef: '体重增长与 IGF-1 SDS 靶窗复核', addedOn: '2026-11-22', answeredOn: null, selectedForExport: true },
        { kind: 'question', content: '最新左手腕骨龄 4.8 岁（生活年龄 6.2 岁，BA-CA = -1.4 年），当前骨龄追赶节奏是否理想？下次拍骨龄片是半年后还是一年后？', sourceRef: '左手腕骨龄 BA-CA 随访', addedOn: '2026-11-24', answeredOn: null, selectedForExport: true },
        { kind: 'checklist', content: '明年春季准备带孩子乘高铁回外婆家 5 天，车载/便携胰岛素冷藏盒在 2–8℃ 控温与安检证明开具方面需要注意什么？', sourceRef: 'rhGH 水剂冷链出行准备', addedOn: '2026-11-26', answeredOn: null, selectedForExport: true }
      ],
      feelings: [
        {
          kind: 'injection_anxiety',
          notedOn: '2026-11-21',
          topic: '从第一针手抖哭泣到小苗主动提醒轮换象限的 550 个夜晚（仅林妈妈本机可见）',
          body: '还记得去年五月刚拿到 GH1 基因报告和激发试验单时，因为我自己也是矮小症过来人，内疚得整夜睡不着。头两个月每晚打针我手都在抖。昨晚小苗洗完澡自己指着左大腿外侧说“妈妈今天轮到左腿3号点啦”，量身高已经 114.6 cm 追上幼儿园中班平均线，眼泪一下就涌出来了。',
          author: '林妈妈（代记家长）',
          private: true
        }
      ],
      reports: [
        { reportKey: 'REP-A1', title: '精氨酸 + 可乐定双药物 GH 激发试验与垂体 3.0T 增强 MRI 报告', kind: '双药GH激发与垂体MRI', reportedOn: '2025-05-10', sourceState: '原件已登记', keyFinding: '精氨酸 GH 峰值 2.80 μg/L，可乐定 GH 峰值 3.40 μg/L（双药均 <5.0 μg/L）；垂体前叶高径 2.6 mm，垂体柄正常。' },
        { reportKey: 'REP-A2', title: 'GH1 基因全外显子组测序与母源家系 Sanger 验证报告', kind: '基因检测报告', reportedOn: '2025-05-15', sourceState: '原件已登记', keyFinding: 'GH1 (17q23.3) c.291+1G>A 杂合剪接位点致病变异（IGHD II 型，母源遗传）。' },
        { reportKey: 'REP-A3', title: '2026-11 满 18 个月随访血清 IGF-1/IGFBP-3、甲功皮质醇与左手腕骨龄报告', kind: 'IGF-1生化与骨龄X线', reportedOn: '2026-11-20', sourceState: '原件已登记', keyFinding: '身高 114.6 cm (-1.42 SD)，GV 9.0 cm/yr，IGF-1 162.0 ng/mL (+0.85 SD)，IGFBP-3 3.82 μg/mL，骨龄 4.8 岁 (BA-CA -1.4 年)，FT4 15.6 pmol/L，FPG 4.85 mmol/L。' }
      ],
      docs: [
        { name: '2025-05-10_林小苗_精氨酸与可乐定双药GH激发试验及垂体MRI报告.pdf', docType: '激发试验与影像原件', docDate: '2025-05-10', state: '已核对' },
        { name: '2025-05-15_林小苗_GH1基因c.291+1G>A家系验证报告.pdf', docType: '基因检测原件', docDate: '2025-05-15', state: '已核对' },
        { name: '2026-11-20_林小苗_IGF1_SDS与左手腕正位骨龄DICOM报告.pdf', docType: '复诊检验与骨龄原件', docDate: '2026-11-20', state: '已登记' }
      ],
      hospitals: [
        { name: '国家儿童医学中心（上海交通大学医学院附属上海儿童医学中心）', dept: '儿科内分泌遗传代谢科', contact: '周六上午生长发育与罕见内分泌专科门诊（林妈妈备注）' },
        { name: '国家儿童医学中心', dept: '内分泌专科护理门诊 / 放射科骨龄室', contact: '每 3 个月核对电子注射笔与部位轮换，每半年拍左手腕骨龄' }
      ],
      savedTrials: [
        {
          nctId: 'NCT04910815',
          recordId: 'CTGOV:NCT04910815',
          snapshotDate: '2026-11-28',
          tierLabel: '字段都对得上',
          matchedCount: 4,
          checkedCount: 4,
          unknownCount: 1,
          statusNote: '登记状态，未核实（中国多中心儿童 PGHD 真实世界生长追赶与安全性登记队列）'
        }
      ]
    },

    /* ==================== 画像 B：张小树 ==================== */
    {
      id: 'profile-b',
      name: '张小树',
      ageYears: 9,
      isDemo: true,
      tag: '9岁8个月 · PROP1 复合杂合变异 + PSIS 垂体柄阻断（MPHD）· 每周长效PEG-rhGH + 甲功替代 · 张爸爸代记',
      headline: '张爸爸代记：6岁4个月确诊多垂体激素缺乏症（PROP1 复合杂合变异 + 垂体 MRI 示垂体柄阻断综合征 PSIS 伴神经垂体异位，精氨酸/ITT 双药激发峰值 1.6 / 1.9 μg/L）；采用每周六晚长效 PEG-rhGH 皮下注射 + 每日晨起左甲状腺素钠替代 + 氢化可的松应急预案；第 3 访次 IGF-1 SDS 曾达 +2.15 SD 超靶窗，经内分泌医生下调处方剂量后平稳回落至 +1.28 SD；第 4 访次偶发右膝生长痛（2 级）经骨科 X 线排除骨骺滑脱（SCFE）后缓解至 1 级。',
      anchorDate: '2023-07-12',
      anchorLabel: 'PSIS多轴替代与每周PEG-rhGH随访起点',
      actionPlan: '【儿科内分泌与罕见病多学科联合门诊（MDT）医嘱原话照录】1. 每周六晚固定时段皮下注射聚乙二醇重组人生长激素注射液（PEG-rhGH，按处方下调后维持刻度，于每周注射后第 4–5 天采血复核 IGF-1 SDS 维持在 0~+2.0 SD 靶窗）；2. 每日晨起空腹（早餐前 30 分钟）规律口服左甲状腺素钠片，维持 FT4 在正常中上水平；3. 晨 8:00 皮质醇当前处于临界正常低值（165 nmol/L），家中常备氢化可的松片，如遇高热 >38.5℃、剧烈呕吐或外伤手术应激必须立即按内分泌应激卡就医补充糖皮质激素防肾上腺危象；4. 如再发持续髋部/膝部疼痛或步态跛行，立即停针并拍双髋正蛙位 X 线排查股骨头骨骺滑脱（SCFE）。',
      dashKeys: ['HEIGHT_SDS', 'IGF1_SDS', 'PITUITARY_AXIS_SCREEN_GRADE', 'BONE_AGE_MATURATION_GRADE'],
      pghdRecord: {
        specimenDate: '2023-07-12',
        geneSymbolText: 'PROP1（5q35.3 · 复合垂体激素缺乏症 CPHD2，OMIM #262600）合并垂体柄阻断综合征（PSIS）',
        variantVerbatimText: '基因检测报告原文摘录：检出 PROP1 基因复合杂合致病变异 c.150delA (p.Arg53Aspfs*112) 与 c.301_302delAG (p.Leu102Cysfs*8)（家长照报告原文抄录，本台不重分类）。',
        inheritanceOriginText: '家系验证原文：c.150delA 遗传自父亲，c.301_302delAG 遗传自母亲，符合常染色体隐性复合杂合遗传。',
        pituitaryMriText: '3.0T 垂体高分辨 MRI 原文（2023-07-05）：典型垂体柄阻断综合征（PSIS）三联征——① 垂体前叶明显发育不良（高径仅 1.8 mm，位于蝶鞍底部）；② 垂体柄纤细中段显示不清（阻断）；③ 神经垂体正常鞍内 T1 高信号消失，于第三脑室漏斗隐窝底见异位神经垂体高信号结节（EPP）。',
        midParentalHeightText: '遗传靶身高（MPH）病历记录原文：父身高 174.0 cm，母身高 162.0 cm，按男童公式 (174+162+13)/2 计算遗传靶身高约 174.5 cm（±5 cm）。',
        caregiverProxyText: '代记主体：张爸爸（患儿父亲）负责每周六晚长效 PEG-rhGH 注射、采血时点（注射后第 4 天）对齐与骨龄/多轴化验单整理；张妈妈负责每日晨起左甲状腺素钠服药打卡与应急激素包管理。',
        reportOrg: '北京罕见病诊疗中心 · 儿科内分泌科与医学遗传科',
        reportRef: 'PGHD-PSIS-20230712-02',
        subtypeLabel: 'PROP1 复合杂合 + PSIS 垂体柄阻断 · 多垂体轴缺乏（张爸爸代记）'
      },
      ghProvocationTests: [
        {
          testedOn: '2023-07-06',
          timepointLabel: '确诊基线双药物 GH 激发试验（精氨酸 + 胰岛素低血糖 ITT，在左甲状腺素纠正甲功正常后进行）',
          drug1Name: '盐酸精氨酸静脉滴注（0.5 g/kg）',
          drug1PeakGhUgL: 1.60,
          drug1PeakMin: 60,
          drug2Name: '普通胰岛素静脉低血糖激发（ITT，0.075 U/kg，床旁严密监测血糖与皮质醇）',
          drug2PeakGhUgL: 1.90,
          drug2PeakMin: 45,
          nadirGlucoseMmolL: 2.35,
          provocationNote: '激发试验报告原文：先经左甲状腺素钠纠正中枢性甲减（FT4 恢复至 16.2 pmol/L）后行双药激发。0 min GH 0.18 μg/L；精氨酸各时点最高峰值 1.60 μg/L（60 min）；ITT 激发 30 min 血糖降至 2.35 mmol/L（达有效低血糖刺激标准，伴轻微出汗，即刻予静脉葡萄糖纠正），GH 最高峰值 1.90 μg/L（45 min），同期激发峰值皮质醇 465 nmol/L（基线晨皮质醇 195 nmol/L）。双药 GH 峰值均 <2.0 μg/L，符合重度完全性 GHD 基线。',
          recorderOrg: '北京罕见病诊疗中心 · 儿科内分泌病房 + 张爸爸代记归档'
        }
      ],
      treatments: [
        {
          courseKind: 'levothyroxine_replacement',
          title: '左甲状腺素钠片（中枢性甲减每日晨起空腹替代）',
          regimenText: '处方医嘱原文：2023-06-20 起每日早餐前 30 分钟空腹顿服左甲状腺素钠片（具体微克剂量以每次甲功复查后内分泌处方为准）。',
          startDate: '2023-06-20',
          endDate: null,
          adherencePct: 99,
          missedDoseDays: 0,
          injectionSiteLipoatrophyGrade: 0,
          siteRotationNote: '口服给药，FT4 长期稳定在 15.5–17.2 pmol/L 理想区间。',
          statusText: '在用中',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        },
        {
          courseKind: 'weekly_peg_rhgh',
          title: '聚乙二醇重组人生长激素注射液（每周六晚长效 PEG-rhGH）',
          regimenText: '处方医嘱原文：2023-07-15 起每周六晚 21:00 皮下注射 1 次（起始 0.20 mg/kg/w；2026-05 因 IGF-1 SDS 达 +2.15 SD 由主诊医生在处方上微调下调剂量，具体毫克刻度以处方为准）。',
          startDate: '2023-07-15',
          endDate: null,
          adherencePct: 98,
          missedDoseDays: 0,
          injectionSiteLipoatrophyGrade: 0,
          siteRotationNote: '每周仅注射 1 次（全年 52 针），在左右上臂外侧与左右大腿前外侧四区按周轮换，皮肤完好无硬结或脂肪萎缩（0 级）。',
          statusText: '处方复核调整后在用',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        },
        {
          courseKind: 'hydrocortisone_stress',
          title: '氢化可的松片（ACTH-肾上腺皮质轴储备偏低 · 发热/手术应激备用方案）',
          regimenText: '处方医嘱原文：平时晨 8:00 皮质醇 162–185 nmol/L 暂不需每日固定服药，但随身携带「垂体多轴缺乏肾上腺应激卡」与备用氢化可的松片；遇高热 ≥38.5℃ 或急性胃肠炎呕吐时按医嘱应激剂量启用并急诊测电解质血糖。',
          startDate: '2024-01-10',
          endDate: null,
          adherencePct: 100,
          missedDoseDays: 0,
          injectionSiteLipoatrophyGrade: 0,
          siteRotationNote: '应急包置于书包与家庭药箱，每季度核对有效期。',
          statusText: '在用中（应急预案）',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        }
      ],
      labs: [
        /* 2025-05-10 */
        { metricKey: 'HEIGHT_CM', date: '2025-05-10', value: 121.5, unit: 'cm', carePhase: 'PEG-rhGH第22个月（8岁2个月）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2025-05-10', value: 23.40, unit: 'kg', carePhase: 'PEG-rhGH第22个月', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2025-05-10', value: -2.10, unit: 'SD', carePhase: 'PEG-rhGH第22个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2025-05-10', value: 8.6, unit: 'cm/year', carePhase: 'PEG-rhGH第22个月', method: '半年增量年化折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2025-05-10', value: 215.0, unit: 'ng/mL', carePhase: '注射后第4天采血', method: '化学发光法', org: '检验科' },
        { metricKey: 'IGF1_SDS', date: '2025-05-10', value: 1.35, unit: 'SD', carePhase: '注射后第4天采血', method: '年龄性别校正SDS', org: '检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2025-05-10', value: 4.10, unit: 'μg/mL', carePhase: 'PEG-rhGH第22个月', method: '化学发光法', org: '检验科' },
        { metricKey: 'GH_PEAK_DRUG1', date: '2025-05-10', value: 1.60, unit: 'μg/L', carePhase: '确诊基线精氨酸峰值', method: '化学发光法', org: '内分泌病房历史归档' },
        { metricKey: 'GH_PEAK_DRUG2', date: '2025-05-10', value: 1.90, unit: 'μg/L', carePhase: '确诊基线ITT峰值', method: '化学发光法', org: '内分泌病房历史归档' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2025-05-10', value: 100, unit: '%', carePhase: '每周六晚注射', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2025-05-10', value: 0, unit: '天/月', carePhase: '每周六晚注射', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2025-05-10', value: 0, unit: '级', carePhase: '四区按周轮换完好', method: '门诊皮肤检查', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_YEARS', date: '2025-05-10', value: 5.8, unit: '岁', carePhase: 'CA 8.2岁', method: '左手腕正位X线TW3法', org: '放射科' },
        { metricKey: 'BA_MINUS_CA_YEARS', date: '2025-05-10', value: -2.4, unit: '年', carePhase: 'PEG-rhGH第22个月', method: 'BA-CA差值', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_MATURATION_GRADE', date: '2025-05-10', value: 1, unit: '级', carePhase: '骨龄稳定无关节痛', method: '骨龄与关节评估', org: '儿科内分泌门诊' },
        { metricKey: 'FT4_PMOL_L', date: '2025-05-10', value: 16.4, unit: 'pmol/L', carePhase: '左甲状腺素替代中', method: '化学发光法', org: '检验科' },
        { metricKey: 'TSH_MIU_L', date: '2025-05-10', value: 0.45, unit: 'mIU/L', carePhase: '中枢性甲减（看FT4）', method: '化学发光法', org: '检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2025-05-10', value: 182, unit: 'nmol/L', carePhase: '晨8:00皮质醇', method: '化学发光法', org: '检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2025-05-10', value: 2, unit: '级', carePhase: '合并中枢性甲减替代稳定', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2025-05-10', value: 4.95, unit: 'mmol/L', carePhase: 'PEG-rhGH第22个月', method: '己糖激酶法', org: '检验科' },
        { metricKey: 'HBA1C_PCT', date: '2025-05-10', value: 5.2, unit: '%', carePhase: 'PEG-rhGH第22个月', method: 'HPLC法', org: '检验科' },
        { metricKey: 'BMI_SDS', date: '2025-05-10', value: -0.15, unit: 'SD', carePhase: 'PEG-rhGH第22个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2025-05-10', value: 9.5, unit: '小时/夜', carePhase: '小学二年级', method: '家长睡眠日记', org: '张爸爸代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2025-05-10', value: 2.0, unit: '分', carePhase: '每周1针负担轻', method: '家长照护自评', org: '张爸爸代记' },

        /* 2025-11-15 */
        { metricKey: 'HEIGHT_CM', date: '2025-11-15', value: 125.6, unit: 'cm', carePhase: 'PEG-rhGH第28个月（8岁8个月）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2025-11-15', value: 25.20, unit: 'kg', carePhase: 'PEG-rhGH第28个月', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2025-11-15', value: -1.72, unit: 'SD', carePhase: 'PEG-rhGH第28个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2025-11-15', value: 8.2, unit: 'cm/year', carePhase: 'PEG-rhGH第28个月', method: '半年增量年化折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2025-11-15', value: 248.0, unit: 'ng/mL', carePhase: '注射后第4天采血', method: '化学发光法', org: '检验科' },
        { metricKey: 'IGF1_SDS', date: '2025-11-15', value: 1.62, unit: 'SD', carePhase: '注射后第4天采血', method: '年龄性别校正SDS', org: '检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2025-11-15', value: 4.35, unit: 'μg/mL', carePhase: 'PEG-rhGH第28个月', method: '化学发光法', org: '检验科' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2025-11-15', value: 100, unit: '%', carePhase: '每周六晚注射', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2025-11-15', value: 0, unit: '天/月', carePhase: '每周六晚注射', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2025-11-15', value: 0, unit: '级', carePhase: '四区按周轮换完好', method: '门诊皮肤检查', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_YEARS', date: '2025-11-15', value: 6.7, unit: '岁', carePhase: 'CA 8.7岁', method: '左手腕正位X线TW3法', org: '放射科' },
        { metricKey: 'BA_MINUS_CA_YEARS', date: '2025-11-15', value: -2.0, unit: '年', carePhase: 'PEG-rhGH第28个月', method: 'BA-CA差值', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_MATURATION_GRADE', date: '2025-11-15', value: 1, unit: '级', carePhase: '骨龄正常追赶', method: '骨龄与关节评估', org: '儿科内分泌门诊' },
        { metricKey: 'FT4_PMOL_L', date: '2025-11-15', value: 16.0, unit: 'pmol/L', carePhase: '左甲状腺素替代中', method: '化学发光法', org: '检验科' },
        { metricKey: 'TSH_MIU_L', date: '2025-11-15', value: 0.38, unit: 'mIU/L', carePhase: '中枢性甲减（看FT4）', method: '化学发光法', org: '检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2025-11-15', value: 175, unit: 'nmol/L', carePhase: '晨8:00皮质醇', method: '化学发光法', org: '检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2025-11-15', value: 2, unit: '级', carePhase: '合并中枢性甲减替代稳定', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2025-11-15', value: 5.05, unit: 'mmol/L', carePhase: 'PEG-rhGH第28个月', method: '己糖激酶法', org: '检验科' },
        { metricKey: 'HBA1C_PCT', date: '2025-11-15', value: 5.3, unit: '%', carePhase: 'PEG-rhGH第28个月', method: 'HPLC法', org: '检验科' },
        { metricKey: 'BMI_SDS', date: '2025-11-15', value: -0.10, unit: 'SD', carePhase: 'PEG-rhGH第28个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2025-11-15', value: 9.4, unit: '小时/夜', carePhase: '小学三年级', method: '家长睡眠日记', org: '张爸爸代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2025-11-15', value: 2.0, unit: '分', carePhase: '每周1针负担轻', method: '家长照护自评', org: '张爸爸代记' },

        /* 2026-05-16（第 3 访次：IGF-1 SDS 短暂 +2.15 SD 超靶窗 + 右膝生长痛 2 级排查 SCFE） */
        { metricKey: 'HEIGHT_CM', date: '2026-05-16', value: 129.6, unit: 'cm', carePhase: 'PEG-rhGH第34个月（9岁2个月）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2026-05-16', value: 27.10, unit: 'kg', carePhase: 'PEG-rhGH第34个月', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2026-05-16', value: -1.48, unit: 'SD', carePhase: 'PEG-rhGH第34个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2026-05-16', value: 8.0, unit: 'cm/year', carePhase: 'PEG-rhGH第34个月', method: '半年增量年化折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2026-05-16', value: 312.0, unit: 'ng/mL', carePhase: '超+2.0靶窗触发门诊处方复核', method: '化学发光法', org: '检验科' },
        { metricKey: 'IGF1_SDS', date: '2026-05-16', value: 2.15, unit: 'SD', carePhase: '超+2.0靶窗（医生微调处方）', method: '年龄性别校正SDS', org: '检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2026-05-16', value: 4.85, unit: 'μg/mL', carePhase: 'PEG-rhGH第34个月', method: '化学发光法', org: '检验科' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2026-05-16', value: 96, unit: '%', carePhase: '每周六晚注射', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2026-05-16', value: 1, unit: '天/月', carePhase: '感冒发热停1周', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2026-05-16', value: 0, unit: '级', carePhase: '四区按周轮换完好', method: '门诊皮肤检查', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_YEARS', date: '2026-05-16', value: 7.4, unit: '岁', carePhase: 'CA 9.2岁', method: '左手腕正位X线TW3法', org: '放射科' },
        { metricKey: 'BA_MINUS_CA_YEARS', date: '2026-05-16', value: -1.8, unit: '年', carePhase: 'PEG-rhGH第34个月', method: 'BA-CA差值', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_MATURATION_GRADE', date: '2026-05-16', value: 2, unit: '级', carePhase: '偶发右膝生长痛（双髋X线排除SCFE）', method: '小儿骨科会诊', org: '骨科与内分泌科' },
        { metricKey: 'FT4_PMOL_L', date: '2026-05-16', value: 15.8, unit: 'pmol/L', carePhase: '左甲状腺素替代中', method: '化学发光法', org: '检验科' },
        { metricKey: 'TSH_MIU_L', date: '2026-05-16', value: 0.42, unit: 'mIU/L', carePhase: '中枢性甲减（看FT4）', method: '化学发光法', org: '检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2026-05-16', value: 168, unit: 'nmol/L', carePhase: '晨8:00皮质醇', method: '化学发光法', org: '检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2026-05-16', value: 2, unit: '级', carePhase: '合并中枢性甲减替代稳定', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2026-05-16', value: 5.22, unit: 'mmol/L', carePhase: 'PEG-rhGH第34个月', method: '己糖激酶法', org: '检验科' },
        { metricKey: 'HBA1C_PCT', date: '2026-05-16', value: 5.4, unit: '%', carePhase: 'PEG-rhGH第34个月', method: 'HPLC法', org: '检验科' },
        { metricKey: 'BMI_SDS', date: '2026-05-16', value: -0.05, unit: 'SD', carePhase: 'PEG-rhGH第34个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2026-05-16', value: 9.2, unit: '小时/夜', carePhase: '小学三年级', method: '家长睡眠日记', org: '张爸爸代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2026-05-16', value: 3.5, unit: '分', carePhase: '因膝痛加拍髋片随访', method: '家长照护自评', org: '张爸爸代记' },

        /* 2026-11-18（近期复查：IGF-1 SDS 回落至 +1.28 SD 靶窗内，膝痛消失恢复 1 级） */
        { metricKey: 'HEIGHT_CM', date: '2026-11-18', value: 133.5, unit: 'cm', carePhase: 'PEG-rhGH第40个月（9岁8个月）', method: '儿保站位身高仪', org: '儿科内分泌门诊' },
        { metricKey: 'WEIGHT_KG', date: '2026-11-18', value: 28.90, unit: 'kg', carePhase: 'PEG-rhGH第40个月', method: '电子体重秤', org: '儿科内分泌门诊' },
        { metricKey: 'HEIGHT_SDS', date: '2026-11-18', value: -1.35, unit: 'SD', carePhase: 'PEG-rhGH第40个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'GROWTH_VELOCITY_CM_YR', date: '2026-11-18', value: 7.8, unit: 'cm/year', carePhase: 'PEG-rhGH第40个月', method: '半年增量年化折算', org: '儿科内分泌门诊' },
        { metricKey: 'IGF1_NG_ML', date: '2026-11-18', value: 242.0, unit: 'ng/mL', carePhase: '处方微调后回落靶窗', method: '化学发光法', org: '检验科' },
        { metricKey: 'IGF1_SDS', date: '2026-11-18', value: 1.28, unit: 'SD', carePhase: '回落至0~+2.0安全靶窗', method: '年龄性别校正SDS', org: '检验科' },
        { metricKey: 'IGFBP3_UG_ML', date: '2026-11-18', value: 4.42, unit: 'μg/mL', carePhase: 'PEG-rhGH第40个月', method: '化学发光法', org: '检验科' },
        { metricKey: 'RHGH_ADHERENCE_PCT', date: '2026-11-18', value: 98, unit: '%', carePhase: '每周六晚注射', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'MISSED_DOSE_DAYS', date: '2026-11-18', value: 0, unit: '天/月', carePhase: '每周六晚注射', method: '周注射打卡', org: '张爸爸代记' },
        { metricKey: 'INJECTION_SITE_LIPOATROPHY_GRADE', date: '2026-11-18', value: 0, unit: '级', carePhase: '四区按周轮换完好', method: '门诊皮肤检查', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_YEARS', date: '2026-11-18', value: 8.1, unit: '岁', carePhase: 'CA 9.7岁', method: '左手腕正位X线TW3法', org: '放射科' },
        { metricKey: 'BA_MINUS_CA_YEARS', date: '2026-11-18', value: -1.6, unit: '年', carePhase: 'PEG-rhGH第40个月', method: 'BA-CA差值', org: '儿科内分泌门诊' },
        { metricKey: 'BONE_AGE_MATURATION_GRADE', date: '2026-11-18', value: 1, unit: '级', carePhase: '膝部生长痛缓解跑跳正常', method: '骨龄与关节评估', org: '儿科内分泌门诊' },
        { metricKey: 'FT4_PMOL_L', date: '2026-11-18', value: 16.5, unit: 'pmol/L', carePhase: '左甲状腺素替代稳定', method: '化学发光法', org: '检验科' },
        { metricKey: 'TSH_MIU_L', date: '2026-11-18', value: 0.35, unit: 'mIU/L', carePhase: '中枢性甲减（看FT4）', method: '化学发光法', org: '检验科' },
        { metricKey: 'MORNING_CORTISOL_NMOL_L', date: '2026-11-18', value: 165, unit: 'nmol/L', carePhase: '晨8:00皮质醇（备应激预案）', method: '化学发光法', org: '检验科' },
        { metricKey: 'PITUITARY_AXIS_SCREEN_GRADE', date: '2026-11-18', value: 2, unit: '级', carePhase: '合并中枢性甲减替代稳定', method: '垂体多轴核对', org: '儿科内分泌门诊' },
        { metricKey: 'FASTING_GLUCOSE_MMOL_L', date: '2026-11-18', value: 5.08, unit: 'mmol/L', carePhase: 'PEG-rhGH第40个月', method: '己糖激酶法', org: '检验科' },
        { metricKey: 'HBA1C_PCT', date: '2026-11-18', value: 5.3, unit: '%', carePhase: 'PEG-rhGH第40个月', method: 'HPLC法', org: '检验科' },
        { metricKey: 'BMI_SDS', date: '2026-11-18', value: -0.08, unit: 'SD', carePhase: 'PEG-rhGH第40个月', method: '中国儿童生长标准', org: '儿科内分泌门诊' },
        { metricKey: 'CHILD_SLEEP_HOURS', date: '2026-11-18', value: 9.5, unit: '小时/夜', carePhase: '小学四年级', method: '家长睡眠日记', org: '张爸爸代记' },
        { metricKey: 'PARENT_CARE_BURDEN_SCORE', date: '2026-11-18', value: 2.0, unit: '分', carePhase: '每周1针平稳随访', method: '家长照护自评', org: '张爸爸代记' }
      ],
      growthAnthropometryLogs: [
        {
          measuredOn: '2025-05-10',
          heightMode: '站位身高（2岁后独立可比组）',
          heightCm: 121.5,
          weightKg: 23.40,
          heightSds: -2.10,
          bmiSds: -0.15,
          growthVelocityCmYr: 8.6,
          igf1PairedSds: 1.35,
          measurementPostureNote: '8岁2个月随访：晨起固定靠墙立位测量，每周六晚长效 PEG-rhGH 治疗下年生长速率 8.6 cm/year。',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        },
        {
          measuredOn: '2026-05-16',
          heightMode: '站位身高（2岁后独立可比组）',
          heightCm: 129.6,
          weightKg: 27.10,
          heightSds: -1.48,
          bmiSds: -0.05,
          growthVelocityCmYr: 8.0,
          igf1PairedSds: 2.15,
          measurementPostureNote: '9岁2个月随访：身高 129.6 cm，同期注射后第 4 天采血 IGF-1 SDS 为 +2.15 SD（略超 +2.0 上限），内分泌主任在门诊处方上微调 PEG-rhGH 剂量。',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        },
        {
          measuredOn: '2026-11-18',
          heightMode: '站位身高（2岁后独立可比组）',
          heightCm: 133.5,
          weightKg: 28.90,
          heightSds: -1.35,
          bmiSds: -0.08,
          growthVelocityCmYr: 7.8,
          igf1PairedSds: 1.28,
          measurementPostureNote: '9岁8个月随访：身高 133.5 cm（Height SDS -1.35 SD），处方微调半年后 IGF-1 SDS 平稳回落至 +1.28 SD 安全靶窗内，GV 保持 7.8 cm/year。',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        }
      ],
      boneAgeOrthoScreens: [
        {
          screenedOn: '2026-05-16',
          evalMethod: '左手腕正位 X 线（TW3 法）+ 双侧髋关节正蛙位 X 线',
          boneAgeYears: 7.4,
          chronologicalAgeYears: 9.2,
          baMinusCaYears: -1.8,
          boneAgeMaturationGrade: 2,
          hipKneeScfeNote: '因近 2 周跳绳后偶诉右侧膝内侧酸痛（2 级），内分泌与小儿骨科立即安排双髋正蛙位及右膝 X 线：双侧股骨头骨骺位置对称正常、Klein 线切过股骨头外侧缘，明确排除股骨头骨骺滑脱（SCFE）；评估为追赶期良性生长痛，嘱补充钙与维生素 D3 并暂缓高强度跳绳 3 周。',
          nextDueNote: '2026-11 复查左手腕骨龄与步态检查。',
          org: '北京罕见病诊疗中心 · 小儿骨科与放射科'
        },
        {
          screenedOn: '2026-11-18',
          evalMethod: '左手腕正位 X 线（TW3 法）',
          boneAgeYears: 8.1,
          chronologicalAgeYears: 9.7,
          baMinusCaYears: -1.6,
          boneAgeMaturationGrade: 1,
          hipKneeScfeNote: '左手腕骨龄 8.1 岁（BA-CA = -1.6 年）；右膝生长痛完全消失，双髋内旋外展无受限、步态稳健，脊柱无侧弯（1 级）。',
          nextDueNote: '2027-05 年度骨龄与青春期第二性征基线评估。',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        }
      ],
      pituitaryAxisScreens: [
        {
          screenedOn: '2026-11-18',
          ft4PmolL: 16.5,
          tshMiuL: 0.35,
          morningCortisolNmolL: 165,
          fastingGlucoseMmolL: 5.08,
          hba1cPct: 5.3,
          pituitaryAxisScreenGrade: 2,
          axisReplacementNote: 'PROP1 变异伴 PSIS 多垂体轴随访（2 级）：① 甲状腺轴：在左甲状腺素钠每日晨服替代下 FT4 16.5 pmol/L 处于理想中上水平（中枢性甲减不以 TSH 为准）；② 肾上腺皮质轴：晨 8:00 皮质醇 165 nmol/L，继续执行发热/手术应激氢化可的松应急预案；③ 性腺轴：当前 9 岁 8 个月双侧睾丸容积 2 mL（Tanner I 期），预计 11–12 岁重点评估促性腺激素轴；④ 糖代谢：FPG 5.08 mmol/L、HbA1c 5.3% 正常。',
          nextDueNote: '2027-02 复查 FT4、晨 8:00 皮质醇/ACTH、IGF-1 与空腹血糖。',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        }
      ],
      adverseEventLogs: [
        {
          loggedOn: '2026-05-16',
          eventCategory: 'igf1_above_window',
          igf1NgMl: 312.0,
          igf1Sds: 2.15,
          igfbp3UgMl: 4.85,
          iihHeadacheFlag: false,
          scfeHipPainFlag: false,
          eventVerbatimNote: '张爸爸代记：2026-05 注射后第 4 天复查 IGF-1 SDS 达 +2.15 SD（超 +2.0 靶窗上限），伴偶发运动后右膝酸痛；无头痛呕吐或视乳头水肿（IIH 阴性），双髋正蛙位 X 线排除股骨头骨骺滑脱（SCFE 阴性）。主诊医生当即在处方上微调下调每周 PEG-rhGH 剂量，2026-11 复查 IGF-1 SDS 已回落至 +1.28 SD。',
          org: '北京罕见病诊疗中心 · 儿科内分泌科'
        }
      ],
      meds: [
        { name: '聚乙二醇重组人生长激素注射液（长效 PEG-rhGH · 家长照处方抄录）', schedule: '每周六晚 21:00 皮下注射 1 次（按 2026-05 门诊复核微调后处方刻度，以处方为准）', since: '2023-07-15', note: '每周长效生长激素替代 · 2–8℃ 冷藏 · 儿科内分泌科处方' },
        { name: '左甲状腺素钠片（家长照处方抄录）', schedule: '每日晨起早餐前 30 分钟空腹口服 1 次（具体微克剂量以处方为准）', since: '2023-06-20', note: '中枢性甲减替代治疗 · 监测 FT4 水平 · 儿科内分泌科处方' },
        { name: '氢化可的松片（发热/呕吐/手术应激备用 · 家长照处方抄录）', schedule: '平时不常服；遇高热 ≥38.5℃ 或急性呕吐应激时按内分泌应激卡说明服用并立即就医', since: '2024-01-10', note: 'PROP1/PSIS 肾上腺皮质轴应激防护 · 儿科内分泌科处方' }
      ],
      visitPrep: [
        { kind: 'question', content: '今年 5 月微调 PEG-rhGH 处方后，本次（11 月）注射后第 4 天采血 IGF-1 SDS 已从 +2.15 SD 回落到 +1.28 SD，年生长速率 7.8 cm/year，接下来半年是否维持当前处方刻度不变？', sourceRef: 'IGF-1 SDS 靶窗回落复核', addedOn: '2026-11-20', answeredOn: null, selectedForExport: true },
        { kind: 'question', content: '小树晨 8:00 皮质醇本次为 165 nmol/L（去年 182 nmol/L），PROP1 变异伴 PSIS 是否需要在寒假安排一次小剂量 ACTH 激发试验复评肾上腺皮质储备？', sourceRef: 'PROP1/PSIS 肾上腺皮质轴随访', addedOn: '2026-11-23', answeredOn: null, selectedForExport: true },
        { kind: 'checklist', content: '小树即将满 10 岁（骨龄 8.1 岁），大约在几岁或骨龄多少岁时需要开始加查 LH、FSH 和睾酮筛查促性腺激素轴？', sourceRef: '青春期性腺轴前瞻随访', addedOn: '2026-11-25', answeredOn: null, selectedForExport: true }
      ],
      feelings: [
        {
          kind: 'school_height_peer',
          notedOn: '2026-11-19',
          topic: '小树在小学四年级升旗仪式从第一排挪到第三排的欣慰（仅张爸爸本机可见）',
          body: '三年前看到垂体 MRI 上“垂体柄阻断、神经垂体异位”和 PROP1 复合杂合变异时，最担心他不仅长不高还会面临终身多激素缺乏的折腾。改用每周六晚一针长效和每天早晨一片优甲乐后，孩子上学完全不受影响。这学期升旗排队他终于从第一排挪到了第三排，回来兴奋地跟我们比划了半天。',
          author: '张爸爸（代记家长）',
          private: true
        }
      ],
      reports: [
        { reportKey: 'REP-B1', title: '3.0T 垂体高分辨 MRI（PSIS 垂体柄阻断三联征）与双药 GH 激发报告', kind: '垂体MRI与双药GH激发', reportedOn: '2023-07-06', sourceState: '原件已登记', keyFinding: '垂体前叶高径 1.8 mm、垂体柄阻断、神经垂体异位（PSIS）；精氨酸 GH 峰值 1.60 μg/L，ITT 峰值 1.90 μg/L。' },
        { reportKey: 'REP-B2', title: 'PROP1 基因复合杂合变异家系全外显子测序报告', kind: '基因检测报告', reportedOn: '2023-07-12', sourceState: '原件已登记', keyFinding: 'PROP1 (5q35.3) c.150delA / c.301_302delAG 复合杂合移码致病变异（父源/母源各一）。' },
        { reportKey: 'REP-B3', title: '2026-11 年度多学科随访 IGF-1 SDS、FT4/晨皮质醇与左手腕 TW3 骨龄报告', kind: 'IGF-1与垂体多轴及骨龄', reportedOn: '2026-11-18', sourceState: '原件已登记', keyFinding: '身高 133.5 cm (-1.35 SD)，GV 7.8 cm/yr，IGF-1 SDS +1.28 SD（回落靶窗内），FT4 16.5 pmol/L，晨皮质醇 165 nmol/L，FPG 5.08 mmol/L，骨龄 8.1 岁 (BA-CA -1.6 年)。' }
      ],
      docs: [
        { name: '2023-07-06_张小树_垂体柄阻断PSIS核磁与精氨酸ITT双药激发报告.pdf', docType: '激发试验与MRI原件', docDate: '2023-07-06', state: '已核对' },
        { name: '2023-07-12_张小树_PROP1复合杂合变异家系基因报告.pdf', docType: '基因检测原件', docDate: '2023-07-12', state: '已核对' },
        { name: '2026-11-18_张小树_PEG-rhGH注射后第4天IGF1与垂体多轴化验单.pdf', docType: '检验与骨龄原件', docDate: '2026-11-18', state: '已登记' }
      ],
      hospitals: [
        { name: '北京罕见病多学科诊疗中心', dept: '儿科内分泌科 / 罕见垂体病多学科联合门诊（MDT）', contact: '每 3–6 个月随访生长速率、IGF-1 SDS 与垂体多轴激素（张爸爸备注）' },
        { name: '北京罕见病多学科诊疗中心', dept: '小儿骨科 / 放射科骨龄室', contact: '年度 TW3 骨龄评估与骨骺滑脱（SCFE）关节安全筛查' }
      ],
      savedTrials: [
        {
          nctId: 'NCT05348291',
          recordId: 'CTGOV:NCT05348291',
          snapshotDate: '2026-11-28',
          tierLabel: '字段都对得上',
          matchedCount: 4,
          checkedCount: 4,
          unknownCount: 1,
          statusNote: '登记状态，未核实（IGHD 与 MPHD/PSIS 基因分型、垂体 MRI 与长程结局自然史队列）'
        }
      ]
    }
  ]

  global.DEMO_DATA = {
    TODAY: TODAY,
    METRIC_GROUPS: METRIC_GROUPS,
    METRIC_DEFS: METRIC_DEFS,
    TRIAL_SAMPLES: TRIAL_SAMPLES,
    profiles: profiles
  }
  global.PGHD_DEMO = global.DEMO_DATA
})(typeof window !== 'undefined' ? window : globalThis)
