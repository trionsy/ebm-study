# 《循证医学》题库提取与合并自检报告

## 结论

- 独立校验：**通过**。
- PDF：8 页，8 张页面图，53 题；页面图位于 `assets/pdf_pages/page_01.webp` 至 `page_08.webp`，宽 1400 px。
- DOCX：156 题（《循证医学》53 题 + 课程章节测试 103 题）；读取 588 个段落及 4 个表格，表格为知识总结，无独立题目。
- 合并去重：209 条源记录 → 152 题；跨文件及 DOCX 内部重复共合并 57 条。
- 答案冲突：0 题；跨页题：2 题；源格式异常提示：2 项。

## 各源题型统计

| 来源 | 题型 | 数量 |
|---|---|---:|
| PDF | 填空 | 7 |
| PDF | 单选 | 21 |
| PDF | 多选 | 7 |
| PDF | 名词解释 | 6 |
| PDF | 简答 | 9 |
| PDF | 论述 | 3 |
| DOCX | 填空 | 7 |
| DOCX | 单选 | 83 |
| DOCX | 多选 | 48 |
| DOCX | 名词解释 | 6 |
| DOCX | 简答 | 9 |
| DOCX | 论述 | 3 |

## 合并后按章节统计

| 章节 | 题数 |
|---|---:|
| 循证医学总论 | 30 |
| 诊断性试验评价 | 2 |
| 系统评价与Meta分析 | 43 |
| 临床研究设计与偏倚 | 14 |
| 临床实践指南与循证护理 | 27 |
| 临床问题与PICO | 6 |
| 证据分级与检索 | 11 |
| 病因/预后/卫生经济学评价 | 19 |

## 合并后按题型统计

| 题型 | 题数 |
|---|---:|
| 填空 | 7 |
| 单选 | 79 |
| 多选 | 48 |
| 名词解释 | 6 |
| 简答 | 9 |
| 论述 | 3 |

## 合并后按原章节统计

| 原章节 | 题数 |
|---|---:|
| 一、填空题 | 7 |
| 二、选择题（A型题） | 21 |
| 二、选择题（X型题） | 7 |
| 三、名词解释 | 6 |
| 四、简答题 | 9 |
| 五、论述题 | 3 |
| 课程章节测试 4.3 | 10 |
| 课程章节测试 5.2 | 7 |
| 课程章节测试 6.3 | 7 |
| 课程章节测试 7.2 | 10 |
| 课程章节测试 8.4 | 14 |
| 课程章节测试 9.4 | 10 |
| 课程章节测试 11.2 | 4 |
| 课程章节测试 12.2 | 8 |
| 课程章节测试 13.2 | 10 |
| 课程章节测试 21.2 | 19 |

## PDF 原卷答案缺失（原卷未提供，不是提取失败）

共 18 题：pdf-terms-01, pdf-terms-02, pdf-terms-03, pdf-terms-04, pdf-terms-05, pdf-terms-06, pdf-简答-01, pdf-简答-02, pdf-简答-03, pdf-简答-04, pdf-简答-05, pdf-简答-06, pdf-简答-07, pdf-简答-08, pdf-简答-09, pdf-论述-01, pdf-论述-02, pdf-论述-03。这些题在 DOCX 对应整理版中有答案，合并记录已保留 DOCX 答案。

## 格式异常／原文遮挡清单

- warning=docx-p0267: source explicitly reports obscured text
- warning=docx-p0327: only 4 options in source

## PDF 跨页题清单

- rawId=pdf-单选-19；pdfPage=[3, 4]；stem=Meta 分析过程中,主要的统计内容包括
- rawId=pdf-多选-25；pdfPage=[4, 5]；stem=Meta 分析的目的是

## 两份文件答案冲突清单

无。

## 合并重复记录清单

- id=ebm-001；count=2；rawIds=['pdf-填空-01', 'docx-p0005']；stem=循证医学的基础可以概括为五个方面:素质良好的临床医生、最佳研究证据、临床流行病学基本方法和知识、患者的参与和协作和必要的医疗环境和条件。
- id=ebm-002；count=2；rawIds=['pdf-填空-02', 'docx-p0006']；stem=循证医学要求的样本量比较大。
- id=ebm-003；count=2；rawIds=['pdf-填空-03', 'docx-p0007']；stem=循证医学与传统医学不同,它以结局终点指标为主要观察指标,如病死率等,而传统医学以疗效为指标,如症状的改善等。
- id=ebm-004；count=2；rawIds=['pdf-填空-04', 'docx-p0008']；stem=循证医学研究的临床问题常常来源于诊断、治疗、预防、转归、病因、副作用等临床实践的各个方面。
- id=ebm-005；count=2；rawIds=['pdf-填空-05', 'docx-p0009']；stem=临床研究按照其科学性和可靠程度,其质量从高到低大体可以分为四级。
- id=ebm-006；count=2；rawIds=['pdf-填空-06', 'docx-p0010']；stem=Meta 分析中偏倚的测量包括:敏感性分析、漏斗图和失效安全系数。
- id=ebm-007；count=2；rawIds=['pdf-填空-07', 'docx-p0011']；stem=Meta 分析常用的统计模型有:固定效应模型和随机效应模型。
- id=ebm-008；count=2；rawIds=['pdf-单选-01', 'docx-p0013']；stem=下列哪项不属于循证医学的基础( )
- id=ebm-009；count=2；rawIds=['pdf-单选-02', 'docx-p0016']；stem=循证医学的证据来源不可是( )
- id=ebm-010；count=2；rawIds=['pdf-单选-03', 'docx-p0019']；stem=临床研究的证据按照其质量可以分为四级,其中第二级是指( )
- id=ebm-011；count=2；rawIds=['pdf-单选-04', 'docx-p0022']；stem=循证医学对于证据是否为最佳的严格评价包括三个层次,以下哪个是错误的( )
- id=ebm-012；count=2；rawIds=['pdf-单选-05', 'docx-p0025']；stem=对内在真实性的评价不需要考虑的因素有( )
- id=ebm-013；count=2；rawIds=['pdf-单选-06', 'docx-p0028']；stem=下列哪项不符合系统评价的特征( )
- id=ebm-014；count=2；rawIds=['pdf-单选-07', 'docx-p0031']；stem=下列哪些不是传统综述的特点( )
- id=ebm-015；count=2；rawIds=['pdf-单选-08', 'docx-p0034']；stem=Meta 分析不容易出现的偏倚有( )
- id=ebm-016；count=2；rawIds=['pdf-单选-09', 'docx-p0037']；stem=Meta 分析属于( )
- id=ebm-017；count=2；rawIds=['pdf-单选-10', 'docx-p0040']；stem=循证医学就是( )
- id=ebm-018；count=2；rawIds=['pdf-单选-11', 'docx-p0043']；stem=循证医学实践的核心是( )
- id=ebm-019；count=2；rawIds=['pdf-单选-12', 'docx-p0046']；stem=循证医学所收集的证据中,质量最佳者为( )
- id=ebm-020；count=2；rawIds=['pdf-单选-13', 'docx-p0049']；stem=Meta 分析在合并各个独立研究结果前应进行( )
- id=ebm-021；count=2；rawIds=['pdf-单选-14', 'docx-p0052']；stem=异质性检验的目的是( )
- id=ebm-022；count=2；rawIds=['pdf-单选-15', 'docx-p0055']；stem=发表偏倚是指( )
- id=ebm-023；count=2；rawIds=['pdf-单选-16', 'docx-p0058']；stem=失效安全数主要用来估计( )
- id=ebm-024；count=2；rawIds=['pdf-单选-17', 'docx-p0061']；stem=失效安全数越大,说明( )
- id=ebm-025；count=2；rawIds=['pdf-单选-18', 'docx-p0064']；stem=如果漏斗图呈明显的不对称,说明( )
- id=ebm-026；count=2；rawIds=['pdf-单选-19', 'docx-p0067']；stem=Meta 分析过程中,主要的统计内容包括( )
- id=ebm-027；count=2；rawIds=['pdf-单选-20', 'docx-p0070']；stem=Meta 分析中敏感性分析主要用于( )
- id=ebm-028；count=2；rawIds=['pdf-单选-21', 'docx-p0073']；stem=下列说法错误的是( )
- id=ebm-029；count=2；rawIds=['pdf-多选-22', 'docx-p0077']；stem=下列说法正确的是( )
- id=ebm-030；count=2；rawIds=['pdf-多选-23', 'docx-p0080']；stem=下列说法错误的是( )
- id=ebm-031；count=2；rawIds=['pdf-多选-24', 'docx-p0083']；stem=循证医学发展的背景包括( )
- id=ebm-032；count=2；rawIds=['pdf-多选-25', 'docx-p0086']；stem=Meta 分析的目的是( )
- id=ebm-033；count=2；rawIds=['pdf-多选-26', 'docx-p0089']；stem=进行 Meta 分析时,如果纳入和排除标准制定过严,那么( )
- id=ebm-034；count=2；rawIds=['pdf-多选-27', 'docx-p0092']；stem=下列说法错误的是( )
- id=ebm-035；count=2；rawIds=['pdf-多选-28', 'docx-p0095']；stem=下列说法正确的是( )
- id=ebm-036；count=2；rawIds=['pdf-terms-01', 'docx-p0099']；stem=循证医学
- id=ebm-037；count=2；rawIds=['pdf-terms-02', 'docx-p0101']；stem=Meta 分析
- id=ebm-038；count=2；rawIds=['pdf-terms-03', 'docx-p0103']；stem=真实性
- id=ebm-039；count=2；rawIds=['pdf-terms-04', 'docx-p0105']；stem=系统评价
- id=ebm-040；count=2；rawIds=['pdf-terms-05', 'docx-p0107']；stem=发表偏倚
- id=ebm-041；count=2；rawIds=['pdf-terms-06', 'docx-p0109']；stem=内在真实性
- id=ebm-042；count=2；rawIds=['pdf-简答-01', 'docx-p0112']；stem=循证医学的基础是什么?
- id=ebm-043；count=2；rawIds=['pdf-简答-02', 'docx-p0118']；stem=循证医学实践的目的是什么?
- id=ebm-044；count=2；rawIds=['pdf-简答-03', 'docx-p0124']；stem=循证医学实践的基本步骤有哪些?
- id=ebm-045；count=2；rawIds=['pdf-简答-04', 'docx-p0130']；stem=证据的质量如何分级?
- id=ebm-046；count=2；rawIds=['pdf-简答-05', 'docx-p0135']；stem=循证医学如何评价证据是否最佳?
- id=ebm-047；count=2；rawIds=['pdf-简答-06', 'docx-p0139']；stem=Meta 分析的目的什么?
- id=ebm-048；count=2；rawIds=['pdf-简答-07', 'docx-p0145']；stem=进行 Meta 分析的指征是什么?
- id=ebm-049；count=2；rawIds=['pdf-简答-08', 'docx-p0150']；stem=Meta 分析的基本步骤是什么?
- id=ebm-050；count=2；rawIds=['pdf-简答-09', 'docx-p0160']；stem=研究证据的来源有哪些?
- id=ebm-051；count=2；rawIds=['pdf-论述-01', 'docx-p0165']；stem=从发展的观点出发试说明循证医学的局限性。
- id=ebm-052；count=2；rawIds=['pdf-论述-02', 'docx-p0173']；stem=试述循证医学、临床流行病学和系统评价之间的联系和区别。
- id=ebm-053；count=2；rawIds=['pdf-论述-03', 'docx-p0179']；stem=试述循证医学与传统临床医学的区别。
- id=ebm-054；count=2；rawIds=['docx-p0190', 'docx-p0221']；stem=下面关于循证护理问题的描述错误的是( )
- id=ebm-055；count=2；rawIds=['docx-p0193', 'docx-p0224']；stem=经典的 PICOS 问题不包括下面哪个要素( )
- id=ebm-058；count=2；rawIds=['docx-p0202', 'docx-p0230']；stem=循证护理问题结构化的常用工具是( )
- id=ebm-072；count=2；rawIds=['docx-p0255', 'docx-p0406']；stem=被认为是评价干预措施疗效的最佳信息资源的是( )

## 独立校验明细

- 题号连续性：PDF 按大题、DOCX 按章节逐组核对。
- 内容完整性：空题干、客观题空选项、选项字母连续性、稳定 ID、原始记录一对一覆盖均核对。
- 答案：PDF 只允许名词解释 6 题、简答 9 题、论述 3 题无原卷答案；DOCX 156 题均须有答案。
- 页数：PDF 实际页数与 WebP 图数量一致。
- 错误数：0。


## 下一阶段建议

建议分为 **8 个批次**并行开展专业核验与精讲编写，每批约 19 题：优先处理 2 个原文遮挡项与所有跨页题，再按章节标签分批；答案冲突当前为 0，如有后续人工改题须重新运行合并与校验脚本。
