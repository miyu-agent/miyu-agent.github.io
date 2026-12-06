<p align="center">
  简体中文 | <a href="README.en.md">English</a>
</p>

# Miyu 官网

> <sub>本文档由 Anthropic 的 Claude Fable 5.2 生成。</sub>

这个仓库是 Miyu 官网的源码，官网地址是 <https://miyu-agent.github.io/>。

官网是一个静态的单页网站，直接打开 `index.html` 即可预览。

## 目录结构

下表说明仓库里各个文件和目录的作用：

| 路径 | 说明 |
|---|---|
| `index.html` | 已经组装完成的页面，由 `src/build.py` 生成，不要直接手动修改 |
| `assets/` | 界面截图（`.webp`）、终端集成功能的录屏（`shell.mp4`、`shell-poster.jpg`），以及各种尺寸的标志图片（`assets/logo/`） |
| `assets/media/` | 首屏以下各个板块使用的真实截图和录屏，每张截图都有浅色和深色两份 |
| `src/page.html` | 页面的骨架和首屏 |
| `src/chapters.html` | 首屏以下的各个板块 |
| `src/hero.css`、`src/chapters.css` | 样式 |
| `src/hero.js`、`src/chapters.js`、`src/icons.js` | 脚本；`icons.js` 是来自 Simple Icons（CC0）的操作系统图标和 GitHub 图标 |
| `src/build.py` | 把样式、脚本和字符画的点阵内联进页面，生成 `index.html` |
| `src/mask.b64`、`src/make_mask.sh` | 开场动画里字符画使用的 220×220 点阵，以及从 `src/logo.png` 重新生成点阵的脚本（需要 ImageMagick 和 Pillow） |
| `src/logo-v2-source.png`、`src/key_logo.py` | 标志的原图，以及去掉背景的脚本（需要 NumPy 和 Pillow） |

## 构建

修改 `src/` 下的任何文件以后，运行下面的命令重新生成 `index.html`：

```sh
python3 src/build.py
```
