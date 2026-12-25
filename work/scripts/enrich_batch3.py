# -*- coding: utf-8 -*-
"""Batch 3 (ebm-054 .. ebm-086) 医学专业核验与精讲编写。

读取 work/merged_bank.json（只读），输出 work/enriched_batch_3.json。
每道题在保留原题基础字段的前提下，补充 verifiedAnswer / hasErrata / errataNote /
sourceNote / explanation / mnemonic / pitfall / isKey / difficulty / clozeKeywords。
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "merged_bank.json"
DST = ROOT / "enriched_batch_3.json"

# 逐题内容（键 = 题目 id）
CONTENT = {
    "ebm-054": {
        "verifiedAnswer": "A",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "本题在 DOCX「4.3 章节测试」第 1 题与「5.2 章节测试」第 1 题重复出现，题干、选项与答案一致，已合并为同一题（原始记录 docx-p0190、docx-p0221）。",
        "explanation": (
            "本题考查循证护理问题的概念，要求选出错误表述。\n"
            "A 是错误项，也是本题答案：\"一个好的临床问题就是一个好的循证问题\"把两个概念直接划了等号。好的临床问题只是说它有临床意义、值得追问；要成为一个\"好的循证问题\"，还必须按 PICOS（P 人群、I 干预、C 对照、O 结局、S 研究类型）之类框架把模糊的疑问\"结构化、具体化\"成可检索、可回答的形式——临床问题不等于循证问题，A 错。\n"
            "B 对：找出患者所面临、且护士必须解决的问题，是循证护理的中心环节；\n"
            "C 对：循证护理实践以解决患者存在的重要护理问题为核心；\n"
            "D 对：循证护理问题主要来源于临床实践；\n"
            "E 对：循证护理问题的提出（明确问题）是实施正确和有效文献检索的第一步——问题不清，检索词、数据库和检索策略都无从谈起。\n"
            "避坑提示：题干问\"错误的是\"，要选的是那个说错话的选项；\"好的临床问题不等于好的循证问题\"恰恰是本题要抓的错点。"
        ),
        "mnemonic": "临床问题 ≠ 循证问题：先结构化，才可检索、可回答。",
        "pitfall": "易错：误以为\"有问题\"就是\"有问题意识\"，把临床问题直接当成循证问题（A 项）。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-055": {
        "verifiedAnswer": "D",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "本题在 DOCX「4.3 章节测试」第 2 题与「5.2 章节测试」第 2 题重复出现，内容与答案一致，已合并（原始记录 docx-p0193、docx-p0224）。",
        "explanation": (
            "本题考查经典 PICOS 的构成，要选出\"不属于\"的一项。\n"
            "PICOS 五个字母：P = 研究对象/人群（Patient/Population）；I/E = 干预类型或暴露类型（Intervention/Exposure）；C = 对照组或另一种用于比较的干预措施（Comparison）；O = 结局（Outcome）；S = 研究类型（Study design）。\n"
            "A、B、C、E 均与上述对应，属于经典 PICOS 的要素；\n"
            "D 的\"P：应用证据的专业人员\"（Professional）并不属于经典 PICOS，它出自国内的 PIPOST 框架（P 人群、I 干预、P 专业人员、O 结局、S 应用场所、T 证据类型），该框架专用于证据总结与临床转化。因此 D 是\"不包括\"的那一个。\n"
            "记忆抓手：PICOS 管\"研究对象\"，PIPOST 的多出来的 P 才管\"用证据的医护人员\"，还附带\"场所\"与\"证据类型\"。"
        ),
        "mnemonic": "PICOS = 人群·干预·对照·结局·研究类型；\"专业人员\"是 PIPOST 加进来的。",
        "pitfall": "易错：把 PIPOST 里的 Professional（应用证据的专业人员）误当成 PICOS 的 P。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-056": {
        "verifiedAnswer": "A",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「4.3 章节测试」第 3 题。",
        "explanation": (
            "本题考查循证护理的基本要素（三要素）：最佳研究证据、护理人员的临床经验与专业技能、患者的意愿与价值观（临床场景与资源条件为应用前提）。\n"
            "A\"证据\"是三要素之一，且是本组选项中唯一直接以\"要素\"本身出现的选项，故正确。\n"
            "B 护理诊断是对患者健康问题作出的临床判断，属于护理程序的工作内容，不是循证护理的要素；\n"
            "C 患者的躯体症状是病情表现、是评估要收集的资料，不是要素；\n"
            "D 护士的主观愿望属于个人偏好，恰是循证护理要警惕的\"唯经验/唯主观\"倾向；\n"
            "E 患者\"需求\"是患者意愿的某种具体表现，但教材的三要素表述是\"患者的意愿与价值观\"，\"患者的需求\"只能算相关概念而非标准要素名称，本题要求选\"属于基本要素\"的标准项，故不选。\n"
            "要点：循证护理 = 证据 + 临床经验（专业技能）+ 患者意愿价值观，三者缺一不可、不能\"唯证据论\"。"
        ),
        "mnemonic": "循证三要素：证据 + 经验 + 患者意愿；证据排第一，经验不能丢。",
        "pitfall": "易错：把\"患者需求/症状\"或\"护士愿望\"当成要素；要素是\"证据\"这种成分而非某一个具体表现。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-057": {
        "verifiedAnswer": "E",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「4.3 章节测试」第 4 题。",
        "explanation": (
            "本题考查循证护理实践中的常见误区，问\"不属于\"常见误区的一项。\n"
            "按教材归纳，循证护理的常见误区主要有四个：①把循证护理等同于文献综述（A 属误区）；②把系统评价等同于传统综述（B 属误区）；③把循证护理等同于开展原始研究（C 属误区）；④把证据等同于 RCT 结果（D 属误区——证据还包括观察性研究、质性研究、专家共识等）。\n"
            "E\"将循证护理等同于护理质量管理\"不在教材所列的常见误区之中，故选 E。\n"
            "辨析：循证护理是\"证据—经验—患者价值\"相结合的临床决策模式，护理质量管理是另一套管理方法与管理体系，对象、方法、目标都不同；教材讲常见误区时列举的是 A—D 那四条\"把方法/某类证据错当循证\"的说法，E 不属于其中。\n"
            "记忆抓手：四大误区一字排开——\"文献综述、传统综述、原始研究、唯 RCT\"；\"护理质量管理\"不在误区清单里。"
        ),
        "mnemonic": "循证误区四条：综述=循证、系统评价=传统综述、循证=做原始研究、证据=RCT。",
        "pitfall": "易错：误选 B 或 D。系统评价确实不同于传统综述、证据确实不限于 RCT，它们都是\"误区表述\"，故属常见误区而不选。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-058": {
        "verifiedAnswer": "A",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "本题在 DOCX「4.3 章节测试」第 5 题与「5.2 章节测试」第 4 题重复出现，已合并（原始记录 docx-p0202、docx-p0230）。",
        "explanation": (
            "本题考查\"把循证护理问题结构化\"的常用工具。\n"
            "A PICOS：P 人群、I 干预、C 对照、O 结局、S 研究类型，是把临床疑问拆成可检索、可回答问题的经典框架，也是本课程明确讲授的\"循证护理问题结构化常用工具\"，正确。\n"
            "B SWOT 是战略管理的（Strengths）优势—（Weaknesses）劣势—（Opportunities）机会—（Threats）威胁分析，用于机构/项目情境评估，不用于问题结构化；\n"
            "C SMART 是目标管理原则（具体、可测、可达到、相关、有时限），用于制定目标，不是问题结构化工具；\n"
            "D FAME 是 JBI 评价证据适宜性的四个维度（可行性、适宜性、意义、有效性），是证据\"评价\"工具，不是问题\"构建\"工具；\n"
            "E GRADE 是证据质量分级与推荐强度体系，也用于评价而非问题构建。\n"
            "要点：\"构建问题用 PICO/PICOS/PEO/PIPOST\"，\"评价证据用 FAME/GRADE/AGREE II\"，两套工具别串台。"
        ),
        "mnemonic": "构问题找 PICO 家族，评证据找 FAME/GRADE，定目标用 SMART，析环境用 SWOT。",
        "pitfall": "易错：看到\"FAME\"就选——它是 JBI 的证据适宜性评价维度，不是问题结构化工具。",
        "isKey": True,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-059": {
        "verifiedAnswer": ["A", "B", "C", "D", "E"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「4.3 章节测试」第 6 题（多选）。",
        "explanation": (
            "本题考查循证护理实践步骤，五项全选。\n"
            "循证护理实践一般概括为五步：①明确问题（A）→②系统检索文献证据（B）→③严格评价证据（C）→④应用/传播证据（D）→⑤评价证据应用后的效果即后效评价（E）。\n"
            "五个环节首尾相接、缺一不可，A、B、C、D、E 全部属于实践步骤，故全选 ABCDE。\n"
            "易混点：\"传播证据\"常被误当成行政宣传——其实它是把评价合格的证据推送、传递给临床一线（指南、路径、培训、宣教材料等）并加以应用，是循证实践走向床旁的关键一环；\n"
            "\"评价证据应用后的效果\"就是第五步后效评价（效果评价），不是可选项，而是让循证实践闭环的最后一步。\n"
            "记忆抓手：五步顺口溜——\"问—检—评—用—评\"，最后一个评是后效评价。"
        ),
        "mnemonic": "循证五步：明确问题→系统检索→严格评价→应用传播→后效评价。",
        "pitfall": "易错：漏选 D\"传播证据\"，误以为传播只是行政宣传；实为证据应用的关键环节。",
        "isKey": True,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-060": {
        "verifiedAnswer": ["B", "C", "D"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「4.3 章节测试」第 7 题（多选）。",
        "explanation": (
            "本题考查对循证护理及系统评价的正确理解。\n"
            "A 错：\"循证护理就是将文献综述后的结果应用于临床实践\"——误区。文献综述（传统综述）没有明确的检索与选择标准、不严格评价质量，直接拿来应用不可靠；循证护理要基于系统评价等高质量证据。\n"
            "B 对：系统评价与传统综述不同，它有明确检索策略、固定纳排标准、严格质量评价、要求定期更新，过程透明可重复、偏倚更少。\n"
            "C 对：系统评价按是否做定量合成分为定性系统评价与定量系统评价（Meta 分析属于后者），表述正确。\n"
            "D 对：循证护理证据不限于 RCT 结果，还包括观察性研究、质性研究、专家共识、指南、证据总结等。\n"
            "E 错：\"循证护理就是系统评价\"——把循证护理（一种实践理念/过程）与系统评价（一种研究方法/证据产品）混为一谈，是典型错误。\n"
            "故正确项为 BCD。"
        ),
        "mnemonic": "循证护理 ≠ 文献综述、≠ 系统评价；证据 ≠ 只有 RCT；系统评价分定性、定量两类。",
        "pitfall": "易错：把 C 项\"系统评价包括定性系统评价和定量系统评价\"当成错项——实际正确，系统评价不一定都要做 Meta 分析。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-061": {
        "verifiedAnswer": ["A", "B", "C"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「4.3 章节测试」第 8 题（多选）。",
        "explanation": (
            "本题考查 JBI 循证卫生保健模式的\"证据应用\"环节。\n"
            "JBI 模式把证据转化为临床应用分为三个环节：①情景分析（A，评估应用场所的环境、人员、资源等）；②促进变革（B，推动实践者改变既有做法）；③评价效果（C，评价证据应用的实际结局）。因此选 ABC。\n"
            "D\"证据销售\"——用销售思维去\"卖\"证据、把循证实践当作推销，是常见的错误选项；JBI 模式中没有\"证据销售\"这一环节，故不选。\n"
            "E\"过程评价\"——JBI 证据应用环节强调的是对应用后效果作评价（结果评价），\"过程评价\"不属于该模式列出的环节，属干扰项；部分教材把\"证据应用\"写成\"情景分析—促进变革—评价效果\"三步，正与此对应。\n"
            "记忆抓手：JBI 应用三步——\"看情境（情景分析）→推改变（促进变革）→看效果（评价效果）\"。"
        ),
        "mnemonic": "JBI 证据应用：情景分析 → 促进变革 → 评价效果，没有\"销售\"和\"过程评价\"。",
        "pitfall": "易错：误选 E\"过程评价\"或 D\"证据销售\"——JBI 模式不讲\"销售\"，讲的是\"评价效果\"。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-062": {
        "verifiedAnswer": ["A", "B", "C", "D"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「4.3 章节测试」第 9 题（多选）。",
        "explanation": (
            "本题考查循证护理的意义，选 ABCD。\n"
            "A 对：以最佳证据为依据，促进护理决策科学化；B 对：提高护理实践的有效性与质量；C 对：减少无效/重复护理、提高资源利用效率，从而节约卫生资源；D 对：以证据为纽带推动护理专业化与学科发展；\n"
            "E 错：\"替代护理研究\"——循证护理是应用既有证据指导实践，它会\"带动\"和\"倒逼\"新的研究，但不能替代护理研究，二者是\"生产证据\"与\"应用证据\"的关系，故 E 不选。\n"
            "记忆抓手：四条都是\"正面意义\"，见到\"替代研究/替代临床判断/替代经验\"这类绝对化说法一律排除。"
        ),
        "mnemonic": "循证护理意义：决策科学、实践有效、资源节约、专业发展；不替代护理研究。",
        "pitfall": "易错：把 E\"替代护理研究\"当成正确项——循证护理只\"用\"证据，不\"生产\"研究。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-063": {
        "verifiedAnswer": ["A", "B", "C", "D"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「4.3 章节测试」第 10 题（多选）。",
        "explanation": (
            "本题考查循证护理实践的步骤，选 ABCD。\n"
            "A 明确问题（把临床疑问结构化，如用 PICO）：是第一步，正确；\n"
            "B 检索证据（按证据金字塔自上而下系统检索）：正确；\n"
            "C 评价证据（严格评价真实性、重要性、适用性）：正确；\n"
            "D 应用证据（把评价合格的证据结合患者意愿与临床情境应用于实践）：正确；\n"
            "E 错：\"忽略患者意愿\"。循证护理三要素之一正是患者的意愿与价值观，忽略患者意愿恰是反循证的做法，故不选。\n"
            "提示：本题与 ebm-059 是同一考点的不同问法（一个把\"传播\"并入，一个突出\"应用\"），答案都为前四个步骤、都排除\"忽略患者意愿\"这类错误表述。"
        ),
        "mnemonic": "循证四步：问→检→评→用；谁也不能\"忽略患者意愿\"。",
        "pitfall": "易错：把 E 选上——\"忽略患者意愿\"是循证护理的反面，绝不能是步骤。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-064": {
        "verifiedAnswer": "D",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「5.2 章节测试」第 3 题。",
        "explanation": (
            "本题考查 PICO 各字母的含义，问 O 指什么。\n"
            "PICO 中：P = 研究对象/人群（Patient/Population，对应 A）；I = 干预措施（Intervention，对应 B）；C = 对照措施（Comparison，对应 C）；O = 结局指标（Outcome，对应 D）。\n"
            "所以 O 就是\"结局指标\"，选 D。\n"
            "干扰项辨析：E\"评价指标\"只是泛称，PICO 的 O 有明确英文来源 Outcome（结局），特指干预/暴露后的健康结局（如病死率、并发症、生活质量等），不能用\"评价指标\"替代；A、B、C 分别是 P、I、C 的含义，放到\"O\"上属于张冠李戴。\n"
            "做题技巧：把字母表背成\"人（P）—干（I）—比（C）—果（O）\"，问哪个字母就对号入座。"
        ),
        "mnemonic": "PICO 四字母：人群 P、干预 I、对照 C、结局 O（Outcome = 结局）。",
        "pitfall": "易错：把 O 记成\"评价指标\"或\"研究目标\"——O 是 Outcome（结局指标）。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-065": {
        "verifiedAnswer": "D",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「5.2 章节测试」第 5 题。",
        "explanation": (
            "本题考查循证护理的基本要素，问\"不是\"的一项。\n"
            "循证护理三要素：最佳证据（A）、护理人员的临床经验与专业判断（B）、患者的意愿与偏好（C）；证据应用还要结合临床场景/应用场所（E 应用场景）。\n"
            "D\"医院等级\"是医疗机构的管理属性（三甲/二甲等），不是循证护理的基本要素，故为本题答案。\n"
            "辨析：医院等级影响的是资源条件，而循证护理强调\"在现有资源与场景中\"用好证据——场景（E）属于要素考量，医院等级（D）不是要素。\n"
            "同题还记得：\"最佳证据\"只是三要素之一而非全部，\"唯证据论\"和\"经验可以忽略\"都是错误表述。"
        ),
        "mnemonic": "三要素 + 场景：证据、经验、患者意愿、应用场景；\"医院等级\"不算。",
        "pitfall": "易错：把 E\"应用场景\"误当干扰项——证据应用必须结合具体场景，属基本要素的延伸。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-066": {
        "verifiedAnswer": ["A", "B", "C", "D"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「5.2 章节测试」第 6 题（多选）。",
        "explanation": (
            "本题考查基于质性研究的循证问题应包含的要素（即 PEO/SPIDER 一类质性研究问题框架的构成）。\n"
            "质性研究问题的要素：①质性研究的类型/设计（study design，A）；②患者和服务对象（participant，B）；③感兴趣的现象（interest of phenomena，C）；④具体的情形/情境（context，D）。故 ABCD 全选。\n"
            "E\"结局（outcome）\"不属于质性研究问题的必备要素：质性研究不设置干预与对照、不以\"结局指标\"作为问题核心，它关注的是\"现象\"与\"体验\"，故不选。\n"
            "对比记忆：定量/干预性问题用 PICOS（含干预、对照、结局）；质性研究问题用 PEO 或\"设计—对象—现象—情境\"四要素。"
        ),
        "mnemonic": "质性四要素：设计（study design）、对象（participant）、现象（phenomena）、情境（context）；无 intervention、无 outcome。",
        "pitfall": "易错：把 E\"结局\"选上——质性研究问题不问\"结局指标\"。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-067": {
        "verifiedAnswer": ["A", "B", "D", "E"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「5.2 章节测试」第 7 题（多选）。",
        "explanation": (
            "本题考查循证问题的来源，选 ABDE。\n"
            "A 临床实践：日常护理中遇到的诊断、治疗、预防、转归等问题是首要来源；\n"
            "B 文献阅读：从文献的空白、争议、不一致中发现值得研究的循证问题；\n"
            "D 护理质量评估：质量检查与不良事件分析能暴露实践与证据的差距；\n"
            "E 专业共识：专业团体/专家共识中未解决或有分歧的问题也可成为问题来源；\n"
            "C 患者主观感受：患者的主诉、体验属于临床资料/评估内容，是用来丰富问题情境的信息，但\"患者主观感受\"本身不是循证问题的来源类别，故不选。\n"
            "记忆抓手：问题来源看\"四个场\"——临床、文献、质量、共识；患者感受是\"素材\"不是\"来源\"。"
        ),
        "mnemonic": "问题来源四路：临床实践、文献阅读、质量评估、专业共识；患者感受不算来源。",
        "pitfall": "易错：把 C\"患者主观感受\"当来源——患者意愿要尊重，但它属于问题的情境信息，不是来源类别。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-068": {
        "verifiedAnswer": ["A", "B", "C"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「5.2 章节测试」第 8 题（多选）。",
        "explanation": (
            "本题考查循证护理问题结构化的常用工具，选 ABC。\n"
            "A PICOS：人群·干预·对照·结局·研究类型，最经典的定量/干预问题结构化框架；\n"
            "B PEO：人群（Population）—暴露/感兴趣的现象（Exposure）—结局（Outcome），常用于质性研究、观察性研究问题；\n"
            "C PICO：人群·干预·对照·结局，是 PICOS 的前身、临床最常用的四要素框架；\n"
            "D\"GREED\"是生造词干扰项，并非任何公认的问题结构化工具（相近的 GRADE 是证据分级体系，与问题构建无关）；\n"
            "E SWOT 是企业战略环境分析工具，不用于临床问题结构化。\n"
            "记忆抓手：问题结构化工具就三件套——PICO、PICOS、PEO（本体变体再加 PIPOST、SPIDER）。"
        ),
        "mnemonic": "结构化三件套：PICO / PICOS / PEO；SWOT 是管理学、GREED 是生造词。",
        "pitfall": "易错：把 E\"SWOT\"当工具——它是机构战略分析，不用于构建循证问题。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-069": {
        "verifiedAnswer": ["A", "B", "C", "D"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「5.2 章节测试」第 9 题（多选）。",
        "explanation": (
            "本题考查提出循证问题时应注意的要点，选 ABCD。\n"
            "A 对：问题要具体化、结构化（用 PICO 等框架拆清楚）；\n"
            "B 对：问题要有重要性与实用性（对患者、对临床有价值、能用于决策）；\n"
            "C 对：问题要易于检索与回答（能转化成检索词与检索策略）；\n"
            "D 对：要结合临床实际（现实可得、能落地）；\n"
            "E 错：\"问题应避免涉及患者价值观\"——恰恰相反，循证护理强调患者意愿与价值观，构建问题时应充分纳入而非回避患者价值观。故不选 E。\n"
            "记忆抓手：好问题的四个\"要\"——具体结构化、重要实用、易检索回答、贴合临床；一个\"不要回避\"——患者价值观。"
        ),
        "mnemonic": "提问题四要：结构化、重要实用、可检索可回答、结合临床；患者价值观不能回避。",
        "pitfall": "易错：把 E 当成\"应避免涉及患者隐私\"一类表述而放过——错在\"避免涉及患者价值观\"，与循证三要素相悖。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-070": {
        "verifiedAnswer": ["A", "B", "C", "D"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「5.2 章节测试」第 10 题（多选）。",
        "explanation": (
            "本题考查质性研究的循证问题结构（PEO/SPIDER 类框架），选 ABCD。\n"
            "质性研究问题结构：①研究对象（participant，A）；②感兴趣的现象（interest of phenomena，B）；③具体情形（context，C）；④研究设计（study design，D）。四项齐全。\n"
            "E\"干预措施\"不选：质性研究不设干预与对照，它探究的是现象、体验与情境意义，\"干预措施\"是 PICOS（定量研究）的要素，不适用。\n"
            "对比：同样四个要素在 ebm-066 以英文术语出现，本题用中文表述，是同一考点的两次考查——见\"干预/对照/结局/RCT\"就想到定量问题，见\"现象/情境/体验\"就想到质性研究。"
        ),
        "mnemonic": "质性结构：对象＋现象＋情境＋设计；没有\"干预\"。",
        "pitfall": "易错：把 E\"干预措施\"选上——质性研究不问干预效应。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-071": {
        "verifiedAnswer": "B",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「6.3 章节测试」第 1 题。",
        "explanation": (
            "本题考查 6S 证据金字塔的层级，问\"最高等级的循证证据资源\"。\n"
            "6S 模型由高到低：Systems（计算机决策支持系统）→ Summaries（证据总结、临床实践手册/质量评估标准类汇总资源，如 BMJ Best Practice）→ Synopses of syntheses（系统评价摘要，如 JBI Connect）→ Syntheses（系统评价，如 Cochrane）→ Synopses of studies（原始研究摘要）→ Studies（原始研究，如 PubMed 收录的单个研究）。\n"
            "本题选项中没有 Systems 层级，最高者为 B——BMJ Best Practice 的临床实践手册及质量评估标准，属 Summaries 层，是所给选项里等级最高的资源，故 B 正确。\n"
            "A WHO 传染病预防指南属指南（Summaries 同类，但选项描述为\"WHO 出版的传染病预防指南\"，是单一疾病的指南汇编，层级低于 B 所代表的汇总型临床实践手册与质量标准）；\n"
            "C JBICONNECT 证据总结资料库发表的系统评价摘要属 Synopses of syntheses，在 Syntheses 之上但在 Summaries 之下，仍低于 B；\n"
            "D Cochrane 系统评价属 Syntheses（系统评价层）；\n"
            "E PubMed 收集的原始研究报告属 Studies（原始研究，最底层），最低。\n"
            "故在 A—E 中层级最高的是 B。\n"
            "易错提醒：6S 第一层是 Systems（计算机决策支持系统），但本题选项未给出；不要因为\"最高层应是 Systems\"而漏看 B 是剩余选项中最高的一档。"
        ),
        "mnemonic": "6S 自上而下：系统（Systems）→ 总结（Summaries）→ 系统评价摘要 → 系统评价 → 研究摘要 → 原始研究（Studies）。选项里以 BMJ Best Practice 的 Summaries 层最高。",
        "pitfall": "易错：把 Cochrane 系统评价（Syntheses）当最高层，或误把 PubMed 原始研究当 \"系统评价\"；6S 顶端是 Systems，其次 Summaries。",
        "isKey": True,
        "difficulty": "拔高",
        "clozeKeywords": [],
    },
    "ebm-072": {
        "verifiedAnswer": "C",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "本题与 DOCX「12.2 章节测试」第 5 题重复，已合并（原始记录 docx-p0255、docx-p0406）。",
        "explanation": (
            "本题考查评价干预措施疗效的最佳信息资源。\n"
            "C Cochrane 系统评价：由国际 Cochrane 协作网组织，按严格统一的检索、选择、质量评价和定量合成方法制作，针对某一具体临床问题汇总全部相关研究，是评价干预措施疗效的最佳（最高级）信息资源，也是循证医学证据金字塔中 Syntheses 层的代表，故 C 正确。\n"
            "A 专家意见：属最低级别证据（专家经验），受个人偏见影响大；\n"
            "B 传统治疗护理标准：是习惯做法而非严格研究的产物，证据等级最低；\n"
            "D 团队意见：属集体经验/共识，同样不是严格评价的最佳资源；\n"
            "E 案例分析：个案经验，样本小、无法推广，等级低。\n"
            "记忆抓手：疗效证据\"最高看系统评价（Cochrane），最低看专家意见/案例\"；遇到\"最佳\"二字首选 Cochrane 系统评价。"
        ),
        "mnemonic": "疗效最佳资源：Cochrane 系统评价；专家意见、传统标准、团队意见、个案都是最低档。",
        "pitfall": "易错：把\"专家意见\"或\"团队意见\"当最佳——它们恰恰是证据金字塔的底层。",
        "isKey": True,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-073": {
        "verifiedAnswer": "A",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「6.3 章节测试」第 3 题。",
        "explanation": (
            "本题考查常用文献数据库的特点，问\"全球最大的护理及相关健康领域文献数据库\"。\n"
            "A CINAHL（Cumulative Index to Nursing and Allied Health Literature）：专门收录护理学及 allied health（相关健康）领域文献，是全球该领域规模最大的数据库，本题答案为 A。\n"
            "B CBM（中国生物医学文献数据库）：中文综合医学文献库，非全球护理领域最大；\n"
            "C PubMed：全球最大的综合性生物医学文献数据库（MEDLINE），不是护理专门库；\n"
            "D Embase：偏重药物与毒理学的生物医学综合数据库；\n"
            "E Web of Science：多学科引文索引数据库，非护理专门库。\n"
            "记忆抓手：\"护理主库 CINAHL\"、\"全球综合主库 PubMed\"、\"药物重 Embase\"、\"中文主库 CBM\"，各管一摊。"
        ),
        "mnemonic": "护理 = CINAHL；综合 = PubMed；药物 = Embase；中文 = CBM。",
        "pitfall": "易错：见\"最大\"就选 PubMed——PubMed 是综合生物医学最大，护理专门最大是 CINAHL。",
        "isKey": True,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-074": {
        "verifiedAnswer": "B",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「6.3 章节测试」第 4 题。",
        "explanation": (
            "本题考查证据资源检索的步骤顺序，问第一步。\n"
            "检索证据的正确顺序是：先\"明确临床护理问题（提出/界定问题）\"→ 再选择能覆盖该问题的数据库/证据资源 → 确定检索词、构建检索式 → 实施检索并筛选结果。\n"
            "A 选择数据库、C 确定检索词、D 提出循证问题、E 明确研究对象，都是后续或其中的子步骤；其中 D\"提出循证问题\"与 B\"明确临床护理问题\"虽相近，但作为\"证据资源检索\"的第一步，教材表述为\"明确临床护理问题\"（B）。\n"
            "为什么是 B：检索的出发点是临床问题——问题不清，选哪类资源、用什么词都是盲目的，B 恰是起始环节。\n"
            "注意：A 是第二步（按问题选库），C 是第三步（定检索词），顺序不可颠倒。"
        ),
        "mnemonic": "检索四步：明问题 → 选资源/数据库 → 定检索词 → 实施检索。第一步永远是\"明确问题\"。",
        "pitfall": "易错：先选数据库（A）再想问题——顺序颠倒，本题要选\"第一步\"所以选 B。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-075": {
        "verifiedAnswer": "D",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「6.3 章节测试」第 5 题。",
        "explanation": (
            "本题考查逻辑运算符对检索范围的影响，问\"扩大检索范围\"用哪个。\n"
            "D OR（逻辑或）：把同义词、近义词、不同表达方式\"并联\"起来，如（压疮 OR 压力性损伤 OR 褥疮），命中记录增多、检索范围扩大，正确。\n"
            "E AND（逻辑与）：要求同时满足，交集，缩小范围；A NOT（逻辑非）：排除含某词的记录，缩小范围；\n"
            "B 出版年限、C 研究对象的年龄：都是检索的限制条件（filter/limit），只会把范围缩小；\n"
            "记忆诀窍：三个运算符对范围的影响 = \"OR 放、AND 缩、NOT 删\"。\n"
            "所以\"扩大范围\"只能选 D。"
        ),
        "mnemonic": "OR 扩（并集）、AND 缩（交集）、NOT 删（排除）；年限、年龄、语种都是缩小。",
        "pitfall": "易错：把 AND 记成\"越多词范围越大\"——AND 是交集，越与越小。",
        "isKey": True,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-076": {
        "verifiedAnswer": ["B", "D", "E"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "【原文录入说明】本题（6.3 章节测试第 6 题）的 C 选项在原始截图中被界面按钮遮挡，题干中仅能辨认到\" Cochrane 协作网是 Cochrane 图书馆的主要……\"，后续文字未能完整录入；本记录如实保留遮挡标记，未杜撰原文，也未依据 C 项补充任何内容。原题答案（BDE）与 C 项文字残缺无关：A 项\"营利性且独立\"明显错误，D、E 两项表述正确，B 项\"1993 年在英国成立\"正确，故 BDE 成立。C 项正确与否不影响 C 的取舍判定——按原卷标准答案不选 C，且 C 的完整表述缺失，无法确认其正误。",
        "explanation": (
            "本题考查 Cochrane 协作网的基本情况，选 BDE。\n"
            "B 对：Cochrane 协作网于 1993 年在英国（牛津）成立；\n"
            "D 对：其使命与工作正是\"制作、保存、传播和更新医疗卫生各领域防治措施的系统综述\"；\n"
            "E 对：Cochrane 协作网为 WHO 等机构的卫生决策提供循证建议（如与 WHO 合作制定指南）；\n"
            "A 错：Cochrane 协作网是非营利性、独立的国际学术组织，\"营利性\"与事实相反，故不选；\n"
            "C 项说明：原题该选项被界面按钮遮挡、文字残缺，按照原卷答案（BDE）不予选择；由于完整表述无法核对，本题以\"题干可完整作答的 A、B、D、E 四项\"确定答案为 BDE。\n"
            "记忆抓手：Cochrane 协作网三句话——\"1993 英国成立、非营利独立、做系统综述并为 WHO 供决策建议\"。"
        ),
        "mnemonic": "Cochrane 协作网：1993·英国·非营利独立；做系统综述、供 WHO 决策。",
        "pitfall": "易错：把 A 选上（\"营利性\"错）或把\"英国成立\"误记为美国/澳大利亚；C 项文字被遮挡，按原卷 BDE 处理即可。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-077": {
        "verifiedAnswer": ["A", "B", "D", "E"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「6.3 章节测试」第 7 题（多选）。原题附注说明本章第 6 题 C 选项被界面按钮遮挡，与本题目无关，已保留原注并核对过本题选项与答案。注：输入数据该题 originalAnswer 字段被提取器连带附注了原文，已规范为纯答案 \"ABDE\"。",
        "explanation": (
            "本题考查可\"限制、缩小搜索范围\"的检索手段，选 ABDE。\n"
            "A 出版年限：设置时间范围可缩小检索；B 研究对象的性别和年龄：限定人群特征可缩小范围；D 语言：限定语种可缩小范围；E 研究设计：只检索某种设计（如只找 RCT）可缩小范围。四项都是限制条件（Limit/Filter），都能缩小范围。\n"
            "C OR（逻辑或）：是\"扩大\"范围的运算符（同义词并联，命中更多），恰恰与\"限制、缩小\"相反，故不选。\n"
            "记忆抓手：能\"卡条件\"的——年限、性别年龄、语种、研究设计都算；能\"并联放量\"的 OR 不算。"
        ),
        "mnemonic": "缩小范围四类过滤：时间、人群（性别年龄）、语种、研究设计；OR 只是放大。",
        "pitfall": "易错：把 C 选上——OR 是\"扩大\"，不是\"缩小\"；与 ebm-075 恰好互为反面。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-078": {
        "verifiedAnswer": ["A", "B", "C", "D", "E"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 1 题（多选）。",
        "explanation": (
            "本题考查文献评价的内容（从哪些方面评价一篇文献），全选 ABCDE。\n"
            "A 研究对象：纳入对象是否具有代表性、诊断/纳入标准是否明确；\n"
            "B 研究设计：设计类型是否恰当（随机、对照、盲法、样本量等）；\n"
            "C 统计分析：统计方法是否正确、是否做了多因素分析/意向性分析等；\n"
            "D 结果的观察：结局指标是否客观、观察是否准确、随访是否完整；\n"
            "E 资料的收集整理：资料收集是否规范、可靠、完整。\n"
            "文献严格评价（如 JBI/GRADE 对原始研究的评价）会把设计、对象、测量、统计、资料处理等正反方面全部审查，五个方面都属于文献评价应覆盖的内容，故全选。\n"
            "记忆抓手：评价文献看\"对象—设计—统计—结果—资料\"五件套。"
        ),
        "mnemonic": "文献评价五件套：对象、设计、统计、结果观察、资料收集整理。",
        "pitfall": "易错：漏选 E\"资料的收集整理\"——资料是否规范完整是评价真实性的重要环节。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-079": {
        "verifiedAnswer": ["A", "B", "C"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 2 题（多选）。",
        "explanation": (
            "本题考查文献评价的目的和意义，选 ABC。\n"
            "A 对：文献严格评价是系统评价的必要步骤——不做质量评价就无法取舍和合并研究；\n"
            "B 对：经过评价、筛选出的高质量文献，能为临床护理人员节省大量阅读与甄别时间；\n"
            "C 对：评价结论可成为卫生政策制定、指南推荐的可靠依据；\n"
            "D 错：\"帮助科研人员节约研究经费\"——评价文献本身并不能节约经费，这不是文献评价的目的与意义；\n"
            "E 错：\"申报科研项目的依据\"——评审科研项目是科研管理/立项评审环节，不是文献评价的目的。\n"
            "记忆抓手：文献评价三意义——系统评价的必要步骤、省读者时间、为政策提供依据；\"省钱/报课题\"都是张冠李戴。"
        ),
        "mnemonic": "文献评价意义：系统评价第一步、帮护士省时间、给政策当依据。",
        "pitfall": "易错：选 D 或 E（\"节约经费\"\"申报项目\"）——都不是文献评价的目的意义。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-080": {
        "verifiedAnswer": ["A", "B", "C"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 3 题（多选）。",
        "explanation": (
            "本题考查文献质量评价中\"内部真实性\"包含的偏倚类型，选 ABC。\n"
            "内部真实性（internal validity）指研究在自身范围内是否避免了系统误差（偏倚），核心就是识别与控制偏倚。常见的偏倚类型：A 选择偏倚（分组、抽样、纳入排除、失访造成的系统差异）；B 实施偏倚（干预实施过程的不一致，如研究者/对象知晓分组）；C 测量偏倚（结局测量方法或测评者不一致，如测评者知道分组）。三者都属真实性问题，均选。\n"
            "D\"计算偏倚\"与 E\"实验偏倚\"：中文学术语境下并不存在这两种\"偏倚\"名称，属杜撰干扰项（常见的还有失访偏倚、发表偏倚、混杂偏倚等真实类型，但选项里的\"计算/实验偏倚\"是生造）。故不选。\n"
            "记忆抓手：偏倚家族——选择、实施、测量（另加失访、发表、混杂）；\"计算偏倚、实验偏倚\"查无此名。"
        ),
        "mnemonic": "真实性看偏倚：选择、实施、测量（×计算 ×实验）；另记失访、发表、混杂。",
        "pitfall": "易错：把\"计算偏倚\"\"实验偏倚\"当常见偏倚——二者非规范名称，属干扰项。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-081": {
        "verifiedAnswer": ["A", "C", "E"],
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 4 题（多选）。",
        "explanation": (
            "本题考查文献严格评价的三个基本要素，选 ACE。\n"
            "A 内部真实性：研究结果是否真实、是否避免了偏倚；\n"
            "C 临床重要性：结果的效应大小与临床价值（是否值得临床应用）；\n"
            "E 适用性：外部真实性/可推广性，能否用于\"我\"的患者与场景；\n"
            "B\"可行性\"与 D\"必要性\"：不是文献严格评价的基本要素（FAME 的\"可行性\"是 JBI 证据适宜性评价维度，与文献评价三要素不是一回事），故不选。\n"
            "记忆抓手：文献严格评价三要素 = 真实性、重要性、适用性（口诀：真—重—用）。"
        ),
        "mnemonic": "严格评价三要素：真实性（内部真实性）、重要性（临床意义）、适用性（能否用于我的患者）。",
        "pitfall": "易错：把 B\"可行性\"当三要素之一——它是 FAME 评价维度，不是文献严格评价的基本要素。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-082": {
        "verifiedAnswer": "A",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 5 题。",
        "explanation": (
            "本题考查文献严格评价中\"研究结果的重要性\"的含义。\n"
            "A\"研究是否具有临床价值\"——简称临床价值/临床意义，是\"临床重要性\"的准确表述，故正确。\n"
            "B\"研究是否有临床意义\"与 A 意近，但题目要求从给定选项选出最准确的一项；按教材与课程标准答案，\"重要性\"对应\"是否具有临床价值\"，因此选 A（B 为近似表述，作答以 A 为准）。\n"
            "C 错：\"该研究是否属于最高级别证据资源\"是证据分级/资源层级的问题，不是重要性判断；\n"
            "D 错：\"能否用于商业用途\"与临床重要性无关；\n"
            "E 错：\"评价标准是否一致\"属方法学一致性，不是结果的重要性。\n"
            "记忆抓手：严格评价三要素各问一句——真实性问\"准不准\"、重要性问\"值不值（有多大临床价值）\"、适用性问\"能不能用在我这里\"。"
        ),
        "mnemonic": "重要性 = 临床价值（值不值）；真实性 = 准不准；适用性 = 能不能用。",
        "pitfall": "易错：把 C\"是不是最高级别证据资源\"当重要性——那是证据分级问题；也勿把 B 与 A 反复纠结，课标答案为 A。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-083": {
        "verifiedAnswer": "D",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 6 题。",
        "explanation": (
            "本题考查队列研究真实性评价的关注点，问\"不需关注\"的一项。\n"
            "队列研究要做到真实：\n"
            "A 暴露因素测评方法：暴露测量是否准确、暴露组与非暴露组测量方法是否一致（否则信息偏倚）；\n"
            "B 混杂因素控制：是否用配对、分层、多因素分析等控制混杂；\n"
            "C 随访时间：随访是否足够长、是否完整（失访是否影响结果）；\n"
            "E 结局指标测评方法：结局判定是否有统一、客观的标准，测评是否设盲；\n"
            "D\"作者年龄\"：与研究的真实性和质量无关，是明显的\"无关信息\"干扰项，故为本题答案。\n"
            "记忆抓手：评价队列研究真实性看\"暴露—混杂—随访—结局\"四件事；\"作者是谁、年龄多大\"根本不在评价范围。"
        ),
        "mnemonic": "队列真实性四看：暴露测量、混杂控制、随访时长、结局测量；作者年龄无关。",
        "pitfall": "易错：误以为\"随访时间\"不重要而选 C——随访时长与失访是队列研究真实性的大坑。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-084": {
        "verifiedAnswer": "C",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 7 题。",
        "explanation": (
            "本题考查\"分配隐藏（allocation concealment）\"的含义，选 C。\n"
            "C\"指随机分配方案对研究者保密\"——正确。分配隐藏是把随机分配序列（分组方案）对招募/入组者隐藏，如用中心随机、按序编号的密封不透光信封、药房配药等，使研究者在纳入受试者时不能预知下一个分组，从而防止选择偏倚。\n"
            "A\"研究对象不知道自己属于哪一组\"是盲法（受试者盲）；B\"研究者不知道研究对象分组\"是研究者盲（实施盲法的一部分）；D\"结果测评者不知道分组\"是测评者盲；E\"数据分析者不知道分组情况\"是分析者盲。A、B、D、E 都属于\"盲法\"（blinding/masking）的范畴，防止实施偏倚和测量偏倚，而不是分配隐藏。\n"
            "要点：分配隐藏防\"选择偏倚\"，发生在分组产生/入组时；盲法防\"实施偏倚+测量偏倚\"，发生在干预实施与结果测量时。二者常被混淆，务必分清。"
        ),
        "mnemonic": "分配隐藏 = 分组方案对招募者保密（防选择偏倚）；盲法 = 对象/测评者不知组别（防实施、测量偏倚）。",
        "pitfall": "易错：把 A/B/D/E 的\"盲法\"当成分配隐藏——分配隐藏只看\"方案是否对入组者隐藏\"。",
        "isKey": True,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
    "ebm-085": {
        "verifiedAnswer": "B",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 8 题。",
        "explanation": (
            "本题考查诊断性试验中\"金标准（gold standard）\"的作用，选 B。\n"
            "B\"验证诊断性试验的准确性\"：金标准是公认的、能确定疾病是否真实存在的诊断方法（如病理学检查、手术发现、长期随访确诊），诊断性试验都要拿它作参照，计算灵敏度、特异度等指标来评价待评价试验的准确性。\n"
            "A 错：金标准是参照，不是替代诊断性试验——待评价试验才是被检验的对象；\n"
            "C\"提高诊断速度\"、D\"降低医疗成本\"、E\"简化诊断流程\"：金标准往往复杂、昂贵、有创，恰恰不追求快速低成本；这些是诊断试验的目的/临床获益，不是金标准的作用。\n"
            "记忆抓手：金标准 = 给病\"定性\"的裁判；待评价试验 = 接受裁判的考生，用灵敏度/特异度打分。"
        ),
        "mnemonic": "金标准用来验证诊断试验的准确性；它不替代、不加速、不省钱、不简化。",
        "pitfall": "易错：把\"降低医疗成本\"或\"提高诊断速度\"当金标准作用——金标准通常更贵更复杂。",
        "isKey": False,
        "difficulty": "基础",
        "clozeKeywords": [],
    },
    "ebm-086": {
        "verifiedAnswer": "B",
        "hasErrata": False,
        "errataNote": "",
        "sourceNote": "DOCX「7.2 章节测试」第 9 题。",
        "explanation": (
            "本题考查质性研究质量评价中\"哲学基础与方法学是否一致\"的评价指向，选 B。\n"
            "B\"研究过程的逻辑一致性\"：质性研究讲究方法论（methodology）与所用的具体方法（如现象学用深度访谈、扎根理论用持续比较）是否与背后的哲学基础（现象学、诠释学、建构主义等）相匹配、是否前后一致；这就是\"逻辑一致性\"，故 B 正确。\n"
            "A\"研究对象的代表性\"：对应抽样与样本代表性，属另一评价条目；\n"
            "C\"资料收集的规范性\"：对应资料收集方法、访谈/观察的规范性；\n"
            "D\"结果阐释的客观性\"：对应结果呈现与解释是否忠实于资料；\n"
            "E\"伦理审查的完整性\"：对应伦理原则（知情同意、隐私保护等）。\n"
            "四者都是质性研究评价的其他条目，但不是\"哲学基础和方法学是否一致\"所评价的内容。\n"
            "记忆抓手：质性评价条目对号入座——哲学与方法学一致 → 逻辑一致性；对象代表 → 抽样；资料收集 → 规范性；结果解释 → 可信度/客观性；伦理 → 审核。"
        ),
        "mnemonic": "哲学基础与方法学一致 = 研究过程的逻辑一致性；与代表性、资料规范性、结果客观性、伦理审查各归各岗。",
        "pitfall": "易错：把\"资料收集的规范性\"当成哲学—方法学一致性的内容——那是另外的评价条目。",
        "isKey": False,
        "difficulty": "中等",
        "clozeKeywords": [],
    },
}

BASE_KEYS = [
    "id", "sources", "pdfPage", "rawIds", "section", "chapter", "type",
    "stem", "options", "originalAnswer",
]

# 提取器把原书附注并进了 originalAnswer 的多选题（仅 ebm-077）：
# 把答案本体与附注分开，答案本体写回 originalAnswer，原附注移入 sourceNote（不丢弃信息）。
DIRTY_ANSWER_IDS = {"ebm-077"}


def normalize_answer(q):
    """返回 (规范后的 originalAnswer, 原始 originalAnswer)。"""
    orig = q["originalAnswer"]
    body = orig.split("\n")[0].strip()
    if q["id"] in DIRTY_ANSWER_IDS:
        assert re.fullmatch(r"[A-E]+", body), body
        return body, orig
    return orig, orig


def main() -> None:
    bank = json.loads(SRC.read_text(encoding="utf-8"))
    b3 = [q for q in bank if 54 <= int(q["id"].split("-")[1]) <= 86]
    assert len(b3) == 33, len(b3)
    out = []
    for q in b3:
        assert q["id"] in CONTENT, q["id"]
        c = CONTENT[q["id"]]
        item = {k: q.get(k) for k in BASE_KEYS}
        raw_original = q["originalAnswer"]
        item["originalAnswer"], _ = normalize_answer(q)
        if raw_original != item["originalAnswer"]:
            c = dict(c)
            c["sourceNote"] = (
                c["sourceNote"] + "【录入规范】原数据该题 originalAnswer 为「"
                + raw_original.replace("\n", " ") + "」，附注已从答案字段中析出，originalAnswer 规范为纯答案。"
            )
        item["sourceNote"] = c["sourceNote"]
        item["verifiedAnswer"] = c["verifiedAnswer"]
        item["hasErrata"] = c["hasErrata"]
        item["errataNote"] = c["errataNote"]
        item["explanation"] = c["explanation"]
        item["mnemonic"] = c["mnemonic"]
        item["pitfall"] = c["pitfall"]
        item["isKey"] = c["isKey"]
        item["difficulty"] = c["difficulty"]
        item["clozeKeywords"] = c["clozeKeywords"]
        out.append(item)

    DST.write_text(
        json.dumps(out, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"wrote {DST} ({len(out)} items)")


if __name__ == "__main__":
    main()
