# DreamCatcher Holo · 睡眠图谱

**在线体验**　[中文](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#zh) · [English](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#en) · [한국어](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#ko)

[English](README.en.md) · [한국어](README.ko.md) · [2023 年原始说明](docs/README-2023.md) · [版本记录](CHANGELOG.md) · [手机预览](docs/mobile.png)

这款交互式 Web 应用用 374 条合成记录展示睡眠时长、生活习惯与睡眠障碍标签之间的关系。可按年龄和性别筛选，查看三张图表并导出 CSV。

**一张有 374 条记录的散点图，为什么只能看到 103 个位置？** 年龄和睡眠时长相同的记录落在了同一个点上。2026 年版把这些点变成可点选的气泡，让读者既能看到整体分布，也能查到每个位置有多少条记录。

![睡眠图谱中文版，展示年龄、睡眠时长和记录数](docs/atlas-zh.png)

**离线体验**　把 [index.html](index.html) 下载到本地，用浏览器打开。页面自带数据和原图，支持中文、英文和韩文，无需安装软件或连接服务器。点击右上角「项目历程」可查看原图与改版思路。

## 2023 → 2026

| 阶段 | 想解决的问题 | 实现方式与完成程度 |
| --- | --- | --- |
| [2023 年 11 月 · 原作](https://github.com/Maria0413/DreamCatcher-Holo-sleep_health/commit/60d72b6c690f970f77fdfe77021f360202af6438) | 如何用不同图形观察睡眠数据？ | Jupyter、pandas 清理列名与标签，Seaborn 绘制两张散点图和聚类热图，pyecharts 生成按累计时长加权的桑基图。保留了 [Notebook](20231119.ipynb) 和原始输出。 |
| 2026 年 12 月 · 交互版 | 怎样看见重叠的记录，比较不同分组，并理解线宽的含义？ | Python 校验和打包数据，JavaScript 在浏览器重算统计量，SVG 绘制三张交互图，Canvas 绘制夜景。完成三语界面、年龄与性别筛选、键盘操作、筛选结果导出和离线测试。 |

2026 年版以 Maria 的原项目为基础，由 Codex 辅助完成界面设计、实现、文档和测试。原始 Notebook 与三张 JPG 保留原文件，旧 README 已单独归档。

## 三个可以亲手验证的设计决定

1. **用面积表示重复次数。** 在「时长分布」选择「查看 37 岁、7.2 小时的圆点」，会读到 13 条记录。[原图](WechatIMG43.jpg)里它们重叠在一起。新版保留所有记录，圆内的颜色表示性别构成。
2. **固定坐标顺序，让分组可比较。** [原热图](WechatIMG44.jpg)按聚类排序。[新版热图](docs/correlations.png)固定七项指标的位置，切换筛选时重新计算 Pearson 相关系数。全样本中，睡眠时长与压力水平的相关系数约为 −0.81。它只描述这份合成数据的线性关联。
3. **把线宽的单位交给读者选择。** [原桑基图](WechatIMG45.jpg)使用累计小时数。[新版](docs/flows.png)默认按记录数显示。点选 Normal → 无特定障碍，再切换单位，同一条连线对应 183 条记录或 1,354.1 小时。前者回答有多少条，后者回答累计多久。

## 数据证据与边界

数据来自 Laksika Tharmalingam 的 [Sleep Health and Lifestyle Dataset v2](https://www.kaggle.com/datasets/uom190346a/sleep-health-and-lifestyle-dataset/versions/2)，发布者标明为合成示例数据，按 [CC0](https://creativecommons.org/publicdomain/zero/1.0/) 开放。[本地 CSV](data/Sleep_health_and_lifestyle_dataset.csv) 实际包含 374 行数据、13 列，页面和导出使用其中 10 列。

- 原仓库未附 CSV。构建脚本将补入的 CSV 与旧 Notebook 保存的桑基图明细逐行比较，374 条记录的 BMI 分类、睡眠障碍标签与时长全部一致。其余字段来自 v2，无法证明与当年的本地文件完全相同。
- 保留原有的 Normal 和 Normal Weight 两种写法。新版按 CSV 原标签显示 None。旧代码曾把缺失标签填成 None，不能由旧输出判断哪些值曾缺失。
- 样本构成不均。例如 50–59 岁的 96 条记录全部标为女性，选择同年龄段男性时页面显示空结果。合成数据不能用于临床推断。
- 作品范围是离线数据探索。未实现自动睡眠采集、设备接入或矩形树图，也未开展用户效果评测。

## 复现与维护

编辑 [src](src/) 中的 HTML、CSS 和 JavaScript，随后在项目根目录运行以下命令。构建仅使用 Python 3.9+ 标准库，读取已保存的 Notebook 输出，不执行旧单元格。

```sh
python3 build.py
python3 -m unittest discover -s tests -v
```

[build.py](build.py) 校验 Notebook 与 CSV 的 SHA-256、374 行顺序及三个字段，随后生成独立的 index.html。另有[浏览器测试](tests/browser.cjs)，环境已安装 Node.js、Playwright 与 Chrome 时可运行 `node tests/browser.cjs`。测试覆盖 5 种窗口宽度、三种语言、12 种筛选组合、两种流量单位、键盘选择与 CSV 下载。
