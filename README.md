# polarzone.me

个人网站。首页是小王子（`index.html`），天上的两颗小行星通向文章（`/blog/`，时间线在 `/blog/timeline/`）和作品（`/works/`）。推到 `main` 后由 GitHub Pages（自带的 Jekyll）发布。

文章页是一张可以放大的星图（`map.js`）：一年一个星系，一个月一颗行星，一篇文章一颗卫星，都从 `_posts/` 自动生成。

写文章：新建 `_posts/年-月-日-英文短名.md`，开头写标题，下面是 Markdown 正文。英文短名就是网址。

```
---
title: 标题
planet: lamp
---

正文
```

`planet` 是这篇文章的星球上放什么，可选的都画在 `_includes/thing.html` 里，不写就是玫瑰；星球的地貌画在 `_includes/surface.html`，颜色在 `_includes/planet.html`，用同一个名字。星球的大小按字数自动算。

作品写在 `_data/works.yml`。

图片放在 `blog/images/`，正文里写 `![说明](../images/文件名.jpg)`。

字体是霞鹜文楷（`fonts/`，OFL 许可），按字符分成小块，浏览器只下载用到的。

血染钟楼（games.polarzone.me）在另一个仓库里。
