请继续完成全量数据装配、浏览器全功能与视觉精修实测，以及 GitHub Pages 上线部署：

## 一、编写装配脚本并生成正式全量 `data/*.js`
编写幂等脚本 `work/scripts/build_site_data.py`，将已通过独立医学交叉审计的正式数据严格按 `docs/data_schema.md` 契约转换为：
1. `data/ebm_questions.js`（来自 `work/enriched_batch_1.json` ~ `work/enriched_batch_5.json`，共 **152 题**，`ebm-001` ~ `ebm-152` 完整无缺）：
   - 注意字段精准映射：`verifiedAnswer` -> `answer`、`mnemonic` -> `memoryTip`、`clozeKeywords` -> `keywords`；
   - 保留 `originalAnswer`、`sources`、`pdfPage`、`rawIds`、`section`、`sourceNote`、`isKey`、`difficulty`、`explanation`、`pitfall`；
   - 当 `hasErrata === true` 时，规范生成前端 `errata` 对象（含 `originalAnswer`, `correctedAnswer`, `reason` 等），确保前端勘误双轨徽章正常渲染；
   - 当 `sourceNote` 非空时（如 `ebm-076` 原图按钮遮挡、`ebm-095` 仅 4 项、`ebm-026` 原卷拼写等），确保前端卡片优雅展示原文备注提示；
   - 章节 `chapter` 映射到 `EBM_META.chapters` 的真实 8 个章节，绝不出现“未知章节”或空章节。
2. `data/ebm_cheatsheets.js`（来自 `work/cheatsheets_draft.json`）：
   - 100% 保留全部 **10 个速查板块 + 36 条考前救命红线 + 36 个高频英文缩写**，不要丢失任何内容！如当前前端速查渲染需要适配这三部分结构，请顺手完善 `app.js`/`styles.css` 使「10 大速查板块」「36 条救命红线」「36 个高频缩写表」都展示得极其美观实用、可搜索筛选。
3. `data/ebm_flashcards.js`（来自 `work/flashcards_draft.json`，全部 **72 张翻转记忆卡**，6 大分类全保留）。
4. `data/ebm_meta.js`：
   - 设置 `placeholder: false`（移除占位提示条）；
   - 自动统计真实的 `totalQuestions` (152)、`keyQuestionCount`、`errataCount`、`pdfTotalPages: 8`、`pdfPagePattern: "./assets/pdf_pages/page_{NN}.webp"`、真实 `chapters` 列表与 `examPresets`。

## 二、本地浏览器全量实测与 UI 视觉精修
启动本地静态 HTTP 服务，在 Orca 内置浏览器中用真实 152 题数据做全面测试与视觉检查：
1. 全新加载后检查 `console`：**必须 0 error、0 warning**（前端数据体检也必须 0 告警）。
2. 逐项实测：
   - 速查区（10 板块 + 36 救命红线 + 36 英文缩写 + 证据金字塔 SVG + 四格表计算器 + 效应量计算器 + 森林图/漏斗图）；
   - 高频重点题区与全题库区（验证总数 152、PDF 53、双源 53、勘误 5 题、`ebm-076` 原文遮挡备注、跨页题 `ebm-026`/`ebm-032` PDF 灯箱）；
   - 主观题挖空背诵（实测 `ebm-036`、`ebm-045` 挖空遮罩点击揭晓与全显）；
   - 72 张翻转记忆卡与期末模拟考；
   - 浅色 & 深色护眼模式、顶部栏收起（H 键）持久化；
   - **桌面 1440×900、平板横屏 1024×768、平板竖屏 834×1194** 三视口逐页检查，确认零横向滚动条、零文字截断重叠、卡片视觉精致舒服；如发现任何 UI 小瑕疵直接修好。

## 三、Git 提交并部署到 GitHub Pages
1. 确保 `.gitignore` 合理排除 `source/` 原始大文件或临时缓存（但 `index.html`, `styles.css`, `app.js`, `data/`, `assets/pdf_pages/`, `docs/`, `.nojekyll`, `README.md` 必须提交；`work/` 下的脚本和报告也可保留或按需整理，切勿把几百 KB 之外的无关临时文件推上去）。
2. 提交所有改动到 `main` 分支，使用 `gh repo create trionsy/ebm-study --public --description "《循证医学与循证护理》期末复习与互动刷题站（152题全核验·速查工具·挖空背诵·翻卡·模拟考）" --source . --remote origin --push` 创建并推送公开仓库（若仓库已存在则直接 push）。
3. 通过 `gh api` 开启 GitHub Pages（`main` 分支 `/` 根目录），等待构建部署完成，并实测公网地址 `https://trionsy.github.io/ebm-study/` 返回 200 且核心资源正常加载。

## 完成后汇报
汇报：最新 git commit hash、正式统计数据（题数/重点题/勘误/速查/红线/缩写/翻卡）、浏览器三视口实测与 console 结果、以及 GitHub 仓库与 Pages 公网访问核验结果。
