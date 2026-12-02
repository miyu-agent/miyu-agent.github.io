#!/usr/bin/env python3
"""把 src/ 下的页面拼成可以直接打开的 index.html（单个文件，样式和脚本都内联）。

  page.html       页面骨架和首屏；__CHAPTERS__、__CSS__、__JS__ 三处占位
  chapters.html   首屏以下的各个板块
  hero.css、chapters.css      样式
  icons.js、hero.js、chapters.js  脚本（icons.js 是系统和 GitHub 图标，Simple Icons，CC0）
  mask.b64        开场字符画用的 220×220 点阵（make_mask.sh 生成）

源码里的资源路径写成 ../assets/、media/（方便在 src/ 里直接打开调试），这里统一改成 assets/、assets/media/。
"""
import pathlib

src = pathlib.Path(__file__).resolve().parent
root = src.parent
read = lambda n: (src / n).read_text()

page = read("page.html")
page = page.replace("__CHAPTERS__", read("chapters.html"))
page = page.replace("__CSS__", read("hero.css") + "\n" + read("chapters.css"))
js = 'window.MIYU_MASK="' + read("mask.b64").strip() + '";\n' + read("icons.js") + "\n" + read("hero.js") + "\n" + read("chapters.js")
page = page.replace("__JS__", js)
page = page.replace('"../assets/', '"assets/').replace("'../assets/", "'assets/").replace('"media/', '"assets/media/')
assert "__" not in page.replace("__PI_DEV__", ""), "leftover placeholder"
(root / "index.html").write_text(page)
print("wrote", root / "index.html", f"{len(page.encode()) / 1024:.0f} kB")
