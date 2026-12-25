已完成全量数据装配、浏览器全功能与视觉精修实测、GitHub Pages 上线部署，公网已可访问。

【Git 提交】main 分支 commit ca932b6277775d3c39a70fe749148491e25f1d56（ca932b6），已推送至公开仓库 https://github.com/trionsy/ebm-study （gh repo create --public --source . --push 一次成功）。.gitignore 排除 source/ 原始附件与临时检查产物；index.html/styles.css/app.js/data/assets/pdf_pages/docs/.nojekyll/README 及 work/ 脚本报告全部入库（54 文件，+33818 行）。

【正式统计】152 题完整无缺（ebm-001~152）：单选 79 / 多选 48 / 填空 7 / 名词解释 6 / 简答 9 / 论述 3；高频重点 65；勘误 5（ebm-040/045/049/052/053，主观题长答案采用折叠式双轨：勘误理由+权威依据+原卷全文 details）；双源重题 53、仅 DOCX 99、带 PDF 页码 53（含跨页 ebm-026 P.3–4、ebm-032 P.4–5，灯箱按钮显示区间并可翻页）；8 个真实章节 ch01~ch08 无未知章节；速查 10 板块 + 36 条考前救命红线（编号珊瑚卡网格）+ 36 个高频英文缩写（卡片网格）+ 2 个经典例题演算块；翻卡 72 张 6 分类各 12；META placeholder=false 占位提示条已移除，pdfTotalPages=8。装配脚本 work/scripts/build_site_data.py 幂等（二次运行 unchanged，--check 校验通过），字段映射 verifiedAnswer→answer（多选 list 拼字母）、mnemonic→memoryTip、clozeKeywords→keywords 全部断言校验（关键词 100% 命中答案、答案字母 100% 在选项内）。

【浏览器实测】本地 python http.server 8766 + Orca 内置浏览器：全新加载 console 0 error 0 warning（数据体检零告警）；逐项通过——金字塔 6 层点击高亮+真实题目跳转、四格表计算器 9 指标、效应量计算器 7 指标、森林图/漏斗图 SVG、速查搜索（PRISMA 命中缩写板块）与全展开/收起；题库 152 侧栏、来源筛选 both=53/pdf=53、勘误筛选 5 题、ebm-076 遮挡备注醒目琥珀卡+残缺 C 选项原文保留、ebm-095 仅 4 项正常渲染；ebm-036 挖空 10 遮罩逐个/全显/重置、ebm-045 挖空 8 遮罩+勘误折叠双轨；键盘 A-E/Enter/Space/S/H 判分高亮、错题自动入本、收藏持久化；72 翻卡翻面自评；模拟考 15 题限时组卷→全对交卷 100 分→逐题复盘；深色模式+顶部收起刷新后保留。三视口 1440×900 / 1024×768 / 834×1194 × 五视图共 15 组检查全部零横向滚动、零元素溢出；修复了平板 621–1080px 导航换行问题（五 Tab 单行均分）、筛选栏按钮截断、主观题 Space 重显逻辑、模拟考卡片缺 data-qcard。

【Pages 部署核验】gh api POST pages（main /）开启成功，构建 30.7s 状态 built；公网 https://trionsy.github.io/ebm-study/ 及 styles.css/app.js/四个 data/*.js/page_01.webp/page_08.webp 共 9 个 URL 全部 HTTP 200 且字节数与本地一致；Orca 浏览器打开公网地址实测：152 题/72 卡/10 板块加载正常、console 0 报错、PDF 灯箱加载真实原卷页图（1400px 宽）、五视图无横向滚动。

【遗留】无阻塞事项。work/ 下保留了提取/审计中间产物作存档（约 700KB，任务允许保留）；如后续需要精简仓库体积可另行清理。