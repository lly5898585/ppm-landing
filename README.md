# PPM 落地页（100% 还原图）使用说明

## 文件说明

- `index.html`：页面结构（会读取 `content.json` 注入文案）
- `styles.css`：页面样式（背景渐变、网格、卡片、流程等）
- `content.md`：**你主要改这个**（文案源文件）
- `sync-content.mjs`：把 `content.md` 编译成 `content.json`
- `content.json`：运行脚本生成，给页面读取用
- `assets/value-icons/value-1.png` ~ `value-5.png`：产品价值 5 个图标位（建议 234×120）

## 替换内容（推荐流程）

1. 编辑 `content.md`（按现有结构改文案）
2. 在当前目录执行：

```bash
node ./sync-content.mjs
```

3. 预览页面（为了让 `fetch("./content.json")` 正常工作，建议用本地静态服务器打开）：

```bash
python3 -m http.server 5173
```

然后在浏览器打开 `http://localhost:5173/index.html`

> 说明：如果你直接双击用 `file://` 打开，浏览器可能会阻止读取 `content.json`；但页面仍会显示 HTML 里默认的文案。

## 替换产品价值 5 个图标

- 在 `assets/value-icons/` 下准备 5 张 png：
  - `value-1.png` ～ `value-5.png`
- 推荐尺寸：**234×120**
- 文件名保持不变即可，无需改代码。

