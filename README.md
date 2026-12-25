# 循证医学与循证护理 · 期末复习工作台

纯原生 HTML/CSS/JS，零构建、零外部依赖。双击 `index.html` 离线可用，也可部署到 GitHub Pages 子路径（如 `/ebm-study/`）——所有资源均为相对路径。

**正式数据**：152 题全量（单选 79 / 多选 48 / 填空 7 / 名词解释 6 / 简答 9 / 论述 3），全部经独立医学交叉审计；65 道高频重点、5 处勘误双轨展示、53 题带 PDF 原卷页码（含 2 道跨页题）；10 大速查板块 + 36 条考前救命红线 + 36 个高频英文缩写；72 张翻转记忆卡（6 分类）。

在线访问：<https://trionsy.github.io/ebm-study/>

## 本地预览

```powershell
# 任选其一，在本目录启动静态服务后访问 http://localhost:8080/
python -m http.server 8080
npx serve .
```

## 五大功能区

| Tab | 内容 |
| --- | --- |
| Ⅰ 速查·工具 | 交互式证据金字塔 SVG、诊断四格表计算器、治疗效应量计算器（CER/EER/RR/RRR/ARR/NNT/NNH）、森林图/漏斗图图解、I² 阈值、分类速查表（可搜索折叠） |
| Ⅱ 高频重点题 | `isKey: true` 母题/必考计算/易错题，重点徽章 + 口诀 + 易错警示 |
| Ⅲ 全部题库 | 全量题目；来源/题型/章节/状态筛选 + 实时搜索；单题刷视图（题干 sticky + 长答案独立滚动）与分页浏览（按章节折叠）双布局 |
| Ⅳ 翻转记忆卡 | 分类翻卡 + 掌握度自评 |
| Ⅴ 模拟自测 | 限时组卷 → 统一交卷出分 → 逐题复盘，错题自动入错题本 |

## 核心交互

- 深色护眼模式一键切换（localStorage 持久化，首屏无闪烁）
- 顶部导航 / 筛选栏一键收起展开（快捷键 `H`），状态持久化
- 客观题即时判分、选项高亮；快捷键 `A–E`/`1–5` 选项、`Enter` 下一题、`Space` 显示/隐藏答案、`S` 收藏、`←→` 切题
- 主观题「关键词挖空背诵」：逐个点击揭晓 / 一键全显 / 重新遮罩 + 已掌握/模糊/再背一遍自评（`1/2/3`）
- 原卷 PDF 页灯箱（缩放/翻页/Esc 关闭）；勘误双轨徽章（原卷答案 vs 医学勘误 + 权威依据）
- 做题进度、错题本、收藏、自评、模考历史全部 localStorage 持久化，支持导出/导入 JSON

## 数据契约

见 [`docs/data_schema.md`](./docs/data_schema.md)。四个数据文件挂载全局变量：

- `data/ebm_questions.js` → `window.EBM_QUESTIONS`
- `data/ebm_cheatsheets.js` → `window.EBM_CHEATSHEETS`
- `data/ebm_flashcards.js` → `window.EBM_FLASHCARDS`
- `data/ebm_meta.js` → `window.EBM_META`

当前为**正式全量数据**（152 题 + 10 速查板块 + 36 红线 + 36 缩写 + 72 翻卡 + 8 张原卷页图），由 `work/scripts/build_site_data.py` 从已审计中间产物幂等装配：

```powershell
python work/scripts/build_site_data.py          # 重新生成 data/*.js
python work/scripts/build_site_data.py --check  # 只校验不写文件
```

## 目录

```
index.html / styles.css / app.js     前端三件套
data/                                正式数据（契约见 docs/data_schema.md）
assets/pdf_pages/page_NN.webp        原卷页图（灯箱用，共 8 页）
docs/data_schema.md                  数据契约
work/scripts/build_site_data.py      幂等装配脚本（enriched 批次 + drafts → data/*.js）
work/                                提取/审计中间产物与报告（只读存档）
source/                              原始附件（不入库，.gitignore 排除）
```