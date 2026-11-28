/* 小苗宝 PghdPal · 原发性生长激素缺乏症（PGHD · 罕见病 R3 #64）家长代记工作台 · 原型 v0.1
 * 疾病概要数据（window.DISEASE_PRIMER）—— 36 号四段固定，顺序不可变。
 * ------------------------------------------------------------------
 * 三层信息边界（docs/36-DISEASE-PRIMER.md §2.2）：本概要整体属第 ② 层（解释）。
 *   - 不生成一句针对个人的判断；
 *   - 治疗全景只写「手段类别」，不写具体药名、剂量、疗程、疗效排序、手术指征；
 *   - 非肿瘤慢性病口径（36 号 §2.2 登记的第二句）：
 *     手段按「受累器官与病情轻重」排列，不伪造病期与线序。
 *   - 「选哪一个」的固定出口原话照抄在 landscape.exit 与 landscape.points 两处，
 *     因为闸门 L13 只扫描 intro / points / groups，渲染层用 exit。
 * ------------------------------------------------------------------
 */
window.DISEASE_PRIMER = {
  brand: '小苗宝 PghdPal（品牌占位名）',
  name: '原发性生长激素缺乏症',
  en: 'Primary Growth Hormone Deficiency（PGHD；GH1 / GHRHR / PROP1 / POU1F1 相关）',
  updated: '2026-11-28',

  sections: [
    /* ---------- ① 定义 ---------- */
    {
      id: 'definition',
      title: '定义',
      intro:
        '原发性生长激素缺乏症（Primary Growth Hormone Deficiency，PGHD）是指因下丘脑-垂体生长激素轴先天发育异常、遗传基因变异或特发性因素，'
        + '导致腺垂体合成与分泌生长激素（GH）部分或完全缺乏的一类内分泌罕见疾病。'
        + '临床既可表现为孤立性生长激素缺乏症（IGHD），也可合并促甲状腺激素、促肾上腺皮质激素或促性腺激素缺乏而表现为多垂体激素缺乏症（MPHD / CPHD）。',
      points: [
        '收录与分类：原发性生长激素缺乏症列入国家卫生健康委等部门发布的《第二批罕见病目录》（第 64 项），并在《86 个罕见病病种诊疗指南（2025 年版）》中有专门章节。',
        '体格生长特征（文献描述，不是本台的判断）：患儿出生身长和体重多数在正常范围（部分严重先天性患儿可在生后数月内即出现生长迟缓或新生儿低血糖），典型表现为身高低于同年龄、同性别正常健康儿童生长曲线第 3 百分位（或低于平均数减 2 个标准差，即 -2.0 SDS），且年化生长速率（GV）显著减慢。',
        '分子遗传谱系：孤立性 GHD（IGHD）常与编码生长激素的 GH1 基因（17q23.3，可呈常染色体隐性 IA/IB 型、常染色体显性 II 型）或编码生长激素释放激素受体的 GHRHR 基因（7p14.3）变异相关；多垂体激素缺乏（CPHD）则常涉及垂体转录因子基因 PROP1（5q35.3）、POU1F1（3p11.2）、HESX1、LHX3、LHX4 等变异。',
        '垂体影像学表现：鞍区/垂体增强高分辨 MRI 是评估下丘脑-垂体解剖结构的核心检查，可表现为正常垂体形态、垂体前叶发育不良（高径减小）、空泡蝶鞍，或典型的垂体柄阻断综合征（PSIS：垂体柄纤细/缺如、垂体前叶发育不良伴神经垂体异位高信号），并用于排除颅咽管瘤等继发性鞍区占位。',
        '生化与双药物激发试验基线：由于生长激素呈脉冲式分泌（日间随机血 GH 基础值常处于低水平，不能单靠随机 GH 诊断），临床指南通常要求采用两种不同作用机制的药物（如精氨酸、可乐定、左旋多巴、胰岛素低血糖 ITT 等）进行 GH 激发试验；在排除甲状腺功能减退后，两项试验 GH 峰值均 <10.0 μg/L 支持诊断基线（峰值 <5.0 μg/L 常划分为完全性缺乏，5.0–9.9 μg/L 划分为部分性缺乏）。',
        'IGF-1 与骨龄特征：血清胰岛素样生长因子-1（IGF-1）和胰岛素样生长因子结合蛋白-3（IGFBP-3）由肝脏在 GH 刺激下合成，血中浓度相对稳定，常低于同龄同性别正常参考范围（<-2.0 SDS）；左手腕正位 X 线片骨龄（BA）通常较实际生活年龄（CA）落后 2 年或以上。',
        '多轴伴随表现：合并垂体柄阻断综合征或 PROP1 / POU1F1 等变异的患儿，可在起病时或随访过程中先后出现中枢性甲状腺功能减退（FT4 降低而 TSH 正常或偏低）、中枢性肾上腺皮质功能不全（晨皮质醇偏低，应激状态下易发低血糖或休克）及青春期发育延迟。'
      ],
      sources: [
        { org: '国家卫生健康委', doc: '86 个罕见病病种诊疗指南（2025 年版）· 原发性生长激素缺乏症（目录第 64 项）',
          version: '2025-06-17 印发 / 2025-07-10 公开发布', original: true, kind: 'pdf',
          url: 'https://www.nhc.gov.cn/yzygj/c100068/202507/5b3f41180a42465eb9eec34597bacaf2/files/86%E4%B8%AA%E7%BD%95%E8%A7%81%E7%97%85%E7%97%8D%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882025%E5%B9%B4%E7%89%88%EF%BC%89-20250709181724664.pdf',
          page: '目录第 64 项' },
        { org: 'Pediatric Endocrine Society (PES) · Grimberg A 等', doc: 'Guidelines for Growth Hormone and Insulin-Like Growth Factor-I Treatment in Children and Adolescents: Growth Hormone Deficiency, Idiopathic Short Stature, and Primary Insulin-Like Growth Factor-I Deficiency（Horm Res Paediatr 2016;86(6):361-397）',
          version: '2016', original: true, kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/27884013/', page: '361-397' },
        { org: 'Growth Hormone Research Society (GRS) · Collett-Solberg PF 等', doc: 'Diagnosis, Genetics, and Therapy of Short Stature in Children: A Growth Hormone Research Society International Perspective（Horm Res Paediatr 2019;92(1):1-14）',
          version: '2019', original: true, kind: 'fulltext',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6766423/', page: '1-14' },
        { org: 'Alatzoglou KS / Webb EA / Le Tissier P / Dattani MT', doc: 'Isolated Growth Hormone Deficiency (IGHD) in Childhood and Adolescence（Endocr Rev 2014;35(3):376-432）',
          version: '2014', original: true, kind: 'fulltext',
          url: 'https://pubmed.ncbi.nlm.nih.gov/24450934/', page: '376-432' }
      ]
    },

    /* ---------- ② 医学资料规范和指南情况 ---------- */
    {
      id: 'evidence',
      title: '医学资料规范和指南情况',
      intro:
        '本台里出现的「该记什么、该在什么时候复查」，都应能追到下面某一份文件。'
        + '没拿到原件的行，在表里如实标出来并给可点的二次来源；只给检索入口的，不写成「已取得」。'
        + '表格里的「本台用途」写的是这一行支撑本台哪一块内容，不是对文件本身的评价。',
      table: {
        head: ['机构 / 出处', '文件', '版本 / 年份', '原件', '本台的用途'],
        rows: [
          ['国家卫生健康委（医政司）',
            '86 个罕见病病种诊疗指南（2025 年版）· 原发性生长激素缺乏症（目录第 64 项）',
            '2025-06-17 印发；2025-07-10 公开发布（国卫办医政函〔2025〕252 号）',
            { text: '原件已取得 · 打开官方 PDF ↗', kind: 'pdf',
              url: 'https://www.nhc.gov.cn/yzygj/c100068/202507/5b3f41180a42465eb9eec34597bacaf2/files/86%E4%B8%AA%E7%BD%95%E8%A7%81%E7%97%85%E7%97%8D%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882025%E5%B9%B4%E7%89%88%EF%BC%89-20250709181724664.pdf' },
            '国内 PGHD 诊疗流程、双药物 GH 激发试验基线与多垂体轴随访口径的国内依据'],
          ['Growth Hormone Research Society (GRS)',
            'Diagnosis, Genetics, and Therapy of Short Stature in Children: A GRS International Perspective（Horm Res Paediatr 2019;92(1):1-14）',
            '2019',
            { text: '原件已取得 · 打开 PMC 全文 ↗', kind: 'fulltext',
              url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6766423/' },
            'GH1 / GHRHR / PROP1 遗传学病因、IGF-1 SDS 随访监测及依从性评估的国际共识依据'],
          ['Pediatric Endocrine Society (PES)',
            'Guidelines for Growth Hormone and Insulin-Like Growth Factor-I Treatment in Children and Adolescents（Horm Res Paediatr 2016;86(6):361-397）',
            '2016',
            { text: '原件已取得 · 打开 PubMed 记录 ↗', kind: 'fulltext',
              url: 'https://pubmed.ncbi.nlm.nih.gov/27884013/' },
            'IGF-1 SDS 安全靶窗、良性颅高压/股骨头骨骺滑脱（SCFE）安全监测与过渡期随访口径'],
          ['Endocrine Reviews · Alatzoglou KS / Dattani MT 等',
            'Isolated Growth Hormone Deficiency (IGHD) in Childhood and Adolescence（Endocr Rev 2014;35(3):376-432）',
            '2014',
            { text: '原件已取得 · 打开 PubMed 记录 ↗', kind: 'fulltext',
              url: 'https://pubmed.ncbi.nlm.nih.gov/24450934/' },
            'IGHD IA/IB/II/III 型遗传机制与垂体 MRI 解剖结构描述的背景依据'],
          ['JCEM · Thornton PS 等（heiGHt III 期研究）',
            'Weekly Lonapegsomatropin in Treatment-Naive Children With Growth Hormone Deficiency: The Phase 3 heiGHt Trial（J Clin Endocrinol Metab 2021;106(11):3184-3195）',
            '2021-11',
            { text: '原件已取得 · 打开 PMC 全文 ↗', kind: 'fulltext',
              url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8530723/' },
            '每周一次长效生长激素对比每日短效制剂 52 周年化生长速率与 IGF-1 SDS 动态变化的出处'],
          ['JCEM · Miller BS 等（REAL 4 III 期研究）',
            'Efficacy and Safety of Once-Weekly Somapacitan vs DailyGH in Children With GHD: Results From REAL 4（J Clin Endocrinol Metab 2022;107(12):3378-3388）',
            '2022-12',
            { text: '原件已取得 · 打开 PMC 全文 ↗', kind: 'fulltext',
              url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9681632/' },
            '长效生长激素在儿童 GHD 中的生长速率、骨龄与安全性随访数据出处']
        ]
      },
      points: [
        '指南给的是「通常怎么做」，不是「你该怎么做」；本台引用时一律带机构、文件名与版本/年份。',
        '同一份文件换版本，条目会变。所以本台的引用都标版本；标不出原件的，写「未取得原件，据二次来源」。',
        '本台不做「哪份指南更好」或「短效与长效哪个更好」的比较，只说明它在本文里被用来支撑哪一句。',
        '国家卫健委 2025 年版《86 个罕见病病种诊疗指南》合订本 PDF 中，原发性生长激素缺乏症列于目录第 64 项——本台引用时按该官方合订本标注。'
      ],
      sources: [
        { org: '国家卫生健康委', doc: '86 个罕见病病种诊疗指南（2025 年版）· 原发性生长激素缺乏症', version: '2025-06-17 印发',
          original: true, kind: 'pdf',
          url: 'https://www.nhc.gov.cn/yzygj/c100068/202507/5b3f41180a42465eb9eec34597bacaf2/files/86%E4%B8%AA%E7%BD%95%E8%A7%81%E7%97%85%E7%97%8D%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882025%E5%B9%B4%E7%89%88%EF%BC%89-20250709181724664.pdf',
          page: '目录第 64 项' },
        { org: 'Growth Hormone Research Society (GRS)', doc: 'Diagnosis, Genetics, and Therapy of Short Stature in Children', version: '2019',
          original: true, kind: 'fulltext', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6766423/', page: '1-14' },
        { org: 'Pediatric Endocrine Society (PES)', doc: 'Guidelines for GH and IGF-I Treatment in Children and Adolescents', version: '2016',
          original: true, kind: 'fulltext', url: 'https://pubmed.ncbi.nlm.nih.gov/27884013/', page: '361-397' }
      ]
    },

    /* ---------- ③ 目前治疗全景概要 ---------- */
    {
      id: 'landscape',
      title: '目前治疗全景概要',
      arrangement: '按受累器官与病情轻重排列',
      intro:
        '下面按「受累器官与病情轻重」分组，列出指南与文献里出现过的手段**类别**。'
        + '这是「世上大致有哪些办法」的地图：不含具体商品名推荐、剂量计算、疗程与停药指征，'
        + '也不排先后优劣——那些属于处方与儿科内分泌医生判断。',
      groups: [
        { label: '生长激素替代与皮下注射护理',
          points: [
            '每日皮下注射重组人生长激素（短效制剂这一类别）：指南将其列为补充内源性生长激素缺乏的基础手段类别，通常在睡前皮下注射以模拟生理性夜间分泌节律，具体剂型与剂量完全由主诊医生按体重、生长反应及 IGF-1 水平决定。',
            '每周皮下注射长效生长激素制剂（PEG 化或前药/融合蛋白长效制剂这一类别）：通过延长体内半衰期减少注射频次，是否适用、起始与转换方案属专科处方范畴。',
            '皮下注射部位轮换与局部皮肤照护：在脐周四象限、大腿前外侧、上臂外侧或臀部外上象限之间有规律地轮换注射点，防止同一部位反复注射引起皮下脂肪萎缩或硬结，属家长日常可执行的护理类别。',
            '冷链保存与漏针客观记录：按说明书 2–8℃ 冷藏避光保存（避免冻结或剧烈摇晃）；如遇漏针，本台只如实记录漏针天数供复诊核对，严禁自行在次日双倍补打。'
          ] },
        { label: '体格生长追赶与骨龄监测',
          points: [
            '标准化身长/身高与年化生长速率（GV）追踪：2 岁前采用卧位量床测身长，2 岁后采用固定时段靠墙立位测身高；按相邻测量间隔（通常每 3 个月）折算年化生长速率（cm/year）与年龄性别校正身高 SDS。',
            '左手腕正位 X 线骨龄（BA）评估：按医生安排每 6–12 个月复查左手腕骨龄，观察骨龄落后程度（BA - CA）及骨骺成熟速度，属影像随访类别。',
            '骨骼与关节症状监测：快速追赶生长期需关注是否出现持续髋部或膝部疼痛、跛行（排查股骨头骨骺滑脱 SCFE）以及脊柱侧弯体征，发现异常需及时由儿科内分泌与小儿骨科联合评估。'
          ] },
        { label: '血清 IGF-1 安全靶窗与糖脂代谢监测',
          points: [
            '血清 IGF-1 与 IGFBP-3 定期复查：指南建议将年龄与性别校正的血清 IGF-1 SDS 作为监测依从性与安全性的核心生化指标，通常维持在同龄正常参考区间（如 0 至 +2.0 SDS 靶窗内）；若超出上限，是否调整处方由医生综合评估。',
            '糖代谢与胰岛素敏感性随访：由于生长激素具有拮抗胰岛素的生理效应，定期复查空腹血糖（FPG）、空腹胰岛素及糖化血红蛋白（HbA1c）属常规安全监测类别。'
          ] },
        { label: '下丘脑-垂体多轴激素联合评估与替代',
          points: [
            '甲状腺轴随访与替代（中枢性甲减筛查）：生长激素治疗可加速外周 T4 向 T3 转化，从而暴露原本隐匿的中枢性甲状腺功能减退；定期复查游离甲状腺素（FT4）与 TSH，必要时由医生开具左甲状腺素钠替代，属多轴协同管理类别。',
            '肾上腺皮质轴评估与应激防护：对合并垂体柄阻断综合征（PSIS）或 PROP1 等多垂体激素缺乏的患儿，需定期评估晨 8:00 血清皮质醇与 ACTH；生长激素也可影响 11β-HSD1 酶活性从而暴露潜在皮质醇不足。合并肾上腺皮质功能不全者在发热、感染或手术应激下的糖皮质激素应急方案由内分泌医生专门制定。',
            '青春期与性腺轴随访：进入青春期年龄段后评估第二性征与促性腺激素（LH/FSH/性激素）水平，以及成年身高达成后向成人内分泌科的过渡期重新评估，均属长程随访类别。'
          ] },
        { label: '营养、睡眠、运动与遗传咨询',
          points: [
            '均衡蛋白质、钙与维生素 D 营养支持：保障追赶生长期充足的膳食钙和 25-羟基维生素 D 水平，避免超重或营养不良。',
            '规律夜间睡眠与适宜运动：充足夜间深睡眠与纵向伸展/跳跃类日常运动（合并关节痛或骨科限制者除外）属一般健康促进类别。',
            '医学遗传咨询：针对检出 GH1、GHRHR、PROP1、POU1F1 等明确致病变异的家庭，由遗传咨询门诊提供遗传方式解释与家系咨询。'
          ] }
      ],
      exit: '以上是文献与指南里列出的手段类别，按受累器官与病情轻重排列，不代表任何一项适合你。选哪一个，这一句需要问你的医生。',
      points: [
        '以上手段按受累器官与病情轻重排列（来源：国家卫健委《86 个罕见病病种诊疗指南（2025 年版）》原发性生长激素缺乏症部分；GRS 2019 共识与 PES 2016 指南）；不代表任何一项适合你，选哪一个这一句需要问你的医生。',
        '本段只写类别：不列具体商品名推荐、剂量计算公式、疗程与停药指征。哪一项在什么情况下用，属于处方与医生判断。'
      ],
      sources: [
        { org: '国家卫生健康委', doc: '86 个罕见病病种诊疗指南（2025 年版）· 原发性生长激素缺乏症', version: '2025-06-17 印发',
          original: true, kind: 'pdf',
          url: 'https://www.nhc.gov.cn/yzygj/c100068/202507/5b3f41180a42465eb9eec34597bacaf2/files/86%E4%B8%AA%E7%BD%95%E8%A7%81%E7%97%85%E7%97%8D%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882025%E5%B9%B4%E7%89%88%EF%BC%89-20250709181724664.pdf',
          page: '目录第 64 项' },
        { org: 'Pediatric Endocrine Society (PES)', doc: 'Guidelines for Growth Hormone and IGF-I Treatment in Children and Adolescents', version: '2016',
          original: true, kind: 'fulltext', url: 'https://pubmed.ncbi.nlm.nih.gov/27884013/', page: '361-397' },
        { org: 'Growth Hormone Research Society (GRS)', doc: 'Diagnosis, Genetics, and Therapy of Short Stature in Children',
          version: '2019', original: true, kind: 'fulltext',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6766423/', page: '1-14' }
      ]
    },

    /* ---------- ④ 发展趋势（只写已发生的事实，每条带日期或版本号） ---------- */
    {
      id: 'trend',
      title: '发展趋势',
      intro:
        '这一段只登记「已经发生的事」：目录与指南的版本更替、监管批件、长效制剂临床研究发表。'
        + '每条都带日期或版本号；没拿到原件的，写清是据二次来源。不写预测、不写推荐、不评价好坏。',
      points: [
        '2014-06：Endocrine Reviews 发表 Alatzoglou 与 Dattani 等撰写的《儿童与青少年孤立性生长激素缺乏症（IGHD）》系统综述，梳理了 GH1、GHRHR 等基因变异分型与垂体发育机制。',
        '2016-11：美国儿科内分泌学会（PES）在 Horm Res Paediatr 发布儿童与青少年生长激素及 IGF-1 治疗临床实践指南（Grimberg 等），明确了双药激发试验局限性、IGF-1 SDS 监测靶窗与 SCFE/良性颅高压等安全性随访条目。',
        '2019-09：国际生长激素研究学会（GRS）发布儿童矮小症诊断、遗传学与治疗国际共识（Collett-Solberg 等，PMC6766423），汇总了基因检测适应人群与长效生长激素研发进展。',
        '2021-11：J Clin Endocrinol Metab 发表每周一次长效生长激素隆培促生长素（Lonapegsomatropin）对比每日短效 rhGH 治疗儿童 GHD 的 III 期 heiGHt 随机对照试验结果（Thornton 等，PMC8530723）。',
        '2022-12：J Clin Endocrinol Metab 发表每周一次索马帕西坦（Somapacitan）对比每日短效 rhGH 治疗儿童 GHD 的全球 III 期 REAL 4 随机对照研究结果（Miller 等，PMC9681632）。',
        '2023-09：国家卫生健康委等部门联合发布《第二批罕见病目录》，原发性生长激素缺乏症作为第 64 项正式纳入国家罕见病目录。',
        '2025-06-17：国家卫生健康委办公厅印发《86 个罕见病病种诊疗指南（2025 年版）》（国卫办医政函〔2025〕252 号），2025-07-10 在官网公开发布，其中第 64 项为原发性生长激素缺乏症诊疗指南。'
      ],
      sources: [
        { org: '国家卫生健康委', doc: '86 个罕见病病种诊疗指南（2025 年版）· 原发性生长激素缺乏症', version: '2025-06-17 印发 / 2025-07-10 发布',
          original: true, kind: 'pdf',
          url: 'https://www.nhc.gov.cn/yzygj/c100068/202507/5b3f41180a42465eb9eec34597bacaf2/files/86%E4%B8%AA%E7%BD%95%E8%A7%81%E7%97%85%E7%97%8D%E8%AF%8A%E7%96%97%E6%8C%87%E5%8D%97%EF%BC%882025%E5%B9%B4%E7%89%88%EF%BC%89-20250709181724664.pdf',
          page: '目录第 64 项' },
        { org: 'Thornton PS 等（heiGHt III 期研究）', doc: 'Weekly Lonapegsomatropin in Treatment-Naive Children With GHD（JCEM 2021；PMC8530723）',
          version: '2021-11', original: true, kind: 'fulltext',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8530723/', page: '3184-3195' },
        { org: 'Miller BS 等（REAL 4 III 期研究）',
          doc: 'Efficacy and Safety of Once-Weekly Somapacitan vs Daily GH in Children With GHD（JCEM 2022；PMC9681632）',
          version: '2022-12', original: true, kind: 'fulltext',
          url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9681632/', page: '3378-3388' }
      ]
    }
  ]
};
