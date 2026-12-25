# -*- coding: utf-8 -*-
"""生成示例占位 PDF 页图（assets/pdf_pages/page_01.webp ... page_06.webp）。
正式版由提取 Worker 用真实原卷渲染覆盖；本脚本只写 assets/，不触碰 source/ 与 work/ 数据文件。
安全护栏：若目标页图已存在且不是本脚本生成的占位图（含「示例占位页」水印文本），则跳过不覆盖。
用法：python work/scripts/make_placeholder_pages.py
"""
import os
import fitz

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, "assets", "pdf_pages")
os.makedirs(OUT, exist_ok=True)

def is_our_placeholder(path):
    """占位图由本脚本生成，页面上带有固定水印文字；真实渲染页不含该文字。
    这里用文件大小+重新渲染比对不可靠，改为检查同目录标记文件。"""
    marker = os.path.join(OUT, ".placeholder_marker")
    if not os.path.exists(marker):
        return False
    with open(marker, "r", encoding="utf-8") as f:
        return os.path.basename(path) in f.read().splitlines()

PAGES = [
    ("一、单项选择题（示例）", [
        "1. 循证医学实践的核心三要素是（ A ）",
        "   A. 最佳研究证据、临床专业知识与经验、患者价值观与意愿",
        "   B. 随机对照试验、Meta 分析、系统评价",
        "   C. 提出问题、检索证据、评价证据",
        "   D. 医生经验、患者要求、医院条件",
        "",
        "5. 关于分配隐藏，下列说法正确的是（ B ）",
        "   B. 发生在随机分组之前与分组当时，防止选择偏倚",
    ]),
    ("四、计算题（示例）", [
        "1. 某诊断试验四格表：TP=80，FP=20，FN=10，TN=90。",
        "   求 Se、Sp、PPV、NPV、+LR、−LR、约登指数、准确度。",
        "",
        "   参考答案：Se≈88.9%，Sp≈81.8%，PPV=80%，NPV=90%，",
        "   +LR≈4.89，−LR≈0.136，约登指数≈0.707，准确度=85%。",
    ]),
    ("四、计算题（续·示例）", [
        "2. RCT：对照组 200 人中 40 人卒中，试验组 200 人中 20 人卒中。",
        "   求 CER、EER、RR、RRR、ARR、NNT。",
        "",
        "   参考答案：CER=20%，EER=10%，RR=0.5，RRR=50%，",
        "   ARR=10%，NNT=10（每治疗 10 人多避免 1 例卒中）。",
    ]),
    ("二、多项选择题（示例）", [
        "3. 关于 Meta 分析异质性处理，正确的有（ ABDE ）",
        "   A. I² 阈值：0–25% 低、25–50% 中、>50% 高",
        "   B. P>0.10 且 I²<50% 可选固定效应模型",
        "   D. 亚组分析、敏感性分析、Meta 回归探索来源",
        "   E. 不可解释的实质性异质性可改随机效应或不合并",
    ]),
    ("三、判断题（示例）", [
        "2. 病例对照研究可以直接计算相对危险度 RR。（ × ）",
        "",
        "   勘误说明：原卷答案存疑。病例对照按是否患病抽样，",
        "   无法获得发病率，只能计算 OR=ad/bc；罕见病时 OR≈RR。",
        "   依据：人卫版《循证医学》临床研究设计章节。",
    ]),
    ("五、简答题（示例）", [
        "1. 简述循证护理（EBN）的概念及实践基本步骤。",
        "",
        "   参考答案：审慎、明确、明智地将最佳证据与临床经验、",
        "   患者愿望相结合用于护理决策；步骤：明确问题→检索→",
        "   评价→应用→后效评价（5A）。",
    ]),
]

FONT = "china-s"  # PyMuPDF 内置简体中文 CJK 字体

generated = []
for i, (title, lines) in enumerate(PAGES, start=1):
    out = os.path.join(OUT, f"page_{i:02d}.webp")
    if os.path.exists(out) and not is_our_placeholder(out):
        print("skip (real page exists):", out)
        continue
    doc = fitz.open()
    page = doc.new_page(width=595, height=842)  # A4
    # 期刊风页眉
    page.draw_rect(fitz.Rect(0, 0, 595, 6), color=None, fill=(0.059, 0.361, 0.361))
    page.insert_text((48, 44), "《循证医学》习题 · 示例占位页", fontname=FONT, fontsize=11, color=(0.42, 0.45, 0.44))
    page.insert_text((48, 84), title, fontname=FONT, fontsize=17, color=(0.059, 0.361, 0.361))
    page.draw_line(fitz.Point(48, 96), fitz.Point(547, 96), color=(0.78, 0.82, 0.80), width=0.8)
    y = 130
    for line in lines:
        if line:
            page.insert_text((48, y), line, fontname=FONT, fontsize=12, color=(0.13, 0.16, 0.16))
        y += 26
    # 水印与页脚
    page.insert_text((48, 760), "※ 本页为前端联调占位图，正式原卷页图由提取流程渲染覆盖。", fontname=FONT, fontsize=9, color=(0.706, 0.412, 0.055))
    page.insert_text((48, 800), f"第 {i} 页 / 共 {len(PAGES)} 页（示例）", fontname=FONT, fontsize=10, color=(0.42, 0.45, 0.44))
    pix = page.get_pixmap(matrix=fitz.Matrix(2, 2))  # ~1190px 宽
    pix.pil_save(out, format="WEBP", quality=88)
    doc.close()
    generated.append(os.path.basename(out))
    print("written:", out)

with open(os.path.join(OUT, ".placeholder_marker"), "w", encoding="utf-8") as f:
    f.write("\n".join(generated))
print("done:", len(generated), "pages generated")