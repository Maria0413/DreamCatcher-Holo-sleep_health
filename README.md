# DreamCatcher Holo · 睡眠图谱

**在线体验**　[中文](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#zh) · [English](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#en) · [한국어](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#ko)

[English](README.en.md) · [한국어](README.ko.md) · [2023 年原始说明](docs/README-2023.md) · [版本记录](CHANGELOG.md) · [手机预览](docs/mobile.png)

## [梦境手记 · 记梦、解梦、回看](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#zh-dream)

1. 写一句还记得的画面，选填最在意的细节、醒来的心情和当天压力（0–10 分）。点「帮我解梦」。同一天可以记好几个梦。
2. 「解梦」从感受和[《周公解梦》中的民俗意象](https://zh.wikisource.org/zh-hans/%E5%91%A8%E5%85%AC%E8%A7%A3%E5%A4%A2)给你不同的读法。「联想」把画面和个人经历连起来。「续想」提供三种虚构走向，你也可以写自己的下一幕。提示由浏览器里的 21 类关键词规则生成，未匹配时会给开放式问题。民俗仅供文化参考，不预测吉凶。
3. 点「保存手记」。下次遇到相似的画面或联想，可以展开旧梦重读当时的原话。可搜索、修改和删除。保存的是你写的内容和所选走向，重新打开时按当前语言重新生成提示。
4. 「回看与趋势」可指定截止日，查看 7、14 或 30 天的常见画面、心情和压力自评。一天多次评分先取平均，空白跳过，0 分保留。相邻两段各有至少 3 天评分才比较。某个画面出现和未出现的日子也各需至少 3 天评分才对照。7 分仅为筛选条件。没有打分时不会根据梦猜测压力，也不做诊断。

**手记只存在[当前浏览器](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage)。** 第一次保存时建议设密码，之后可上锁和导出加密 JSON。忘记密码无法找回。选择明文时，同一浏览器的其他使用者和同源网页可能读取记录。清除网站数据或退出无痕模式可能丢失记录，请定期备份。恢复只增加新编号，同编号保留本机版本。在线版和本地文件不共享记录，本地文件的存储支持因浏览器而异。手记与下方睡眠导入相互独立。

[示例 · 解梦与旧梦](docs/dream-read.png) · [示例 · 7 天回看](docs/dream-trend.png)　两张图都使用虚构记录。

## [我的睡眠 · 导入个人记录](https://maria0413.github.io/DreamCatcher-Holo-sleep_health/#zh-my)

1. 在 iPhone「健康」中搜索「睡眠」，先查看是否有实际睡眠记录。可用 [Apple Watch 跟踪睡眠](https://support.apple.com/zh-cn/108906)，也可以按醒来日期手填时长，或用入睡和醒来时间做估算。
2. 在「健康」中点头像 → [导出所有健康数据](https://support.apple.com/zh-cn/guide/iphone/iph5ede58c3d/ios) → 存储到文件 → 我的 iPhone。完整包包含敏感信息，请留在本机。打开「我的睡眠」选择 ZIP 或解压后的主 XML，核对来源、日期和覆盖条数，再点「导入并分析」。这是手动导入，不会后台同步。
3. 查看 7、14 或 30 天的平均值、中位数、最短和最长时长。两周对照以最新醒来日为终点，比较相邻两个 7 天，各至少 3 条才计算差值，漏记不算 0。估算值计入汇总并标记。导入相同日期会替换旧记录。
4. 仅在当前页面内存中处理，应用不上传也不自动保存。关闭、刷新或手机回收页面前，导出 CSV 供下次导入。导出的文件需要自行保管。[手机入口](docs/diary-start.png) · [模拟记录分析截图](docs/diary-demo.png)

每次选择一个 Apple 数据来源，同来源重叠睡眠取并集，扣除明确清醒，忽略仅卧床。间隔不超过 90 分钟的片段按同一段的末次醒来日期归类，间隙不计入时长。日总量含小睡，起止时间展示最长一段，结果可能与「健康」的分日口径不同。无法解压时请先在「文件」里解压，再导入非 CDA 的主 XML。CSV 可用 `sleep_date,sleep_minutes` 两列，例如 `2025-03-02,450`。每行一个醒来日。

## 示例图谱

这款交互式 Web 应用用 374 条合成记录展示睡眠时长、生活习惯与睡眠障碍标签之间的关系。可按年龄和性别筛选，查看三张图表并导出 CSV。

**一张有 374 条记录的散点图，为什么只能看到 103 个位置？** 年龄和睡眠时长相同的记录落在了同一个点上。2026 年版把这些点变成可点选的气泡，让读者既能看到整体分布，也能查到每个位置有多少条记录。

![睡眠图谱中文版，展示年龄、睡眠时长和记录数](docs/atlas-zh.png)

**离线体验**　把 [index.html](index.html) 下载到本地，用浏览器打开。页面自带数据和原图，支持中文、英文和韩文，无需安装软件或连接服务器。点击右上角「项目历程」可查看原图与改版思路。

## 2023 → 2026

| 阶段 | 想解决的问题 | 实现方式与完成程度 |
| --- | --- | --- |
| [2023 年 11 月 · 原作](https://github.com/Maria0413/DreamCatcher-Holo-sleep_health/commit/60d72b6c690f970f77fdfe77021f360202af6438) | 如何用不同图形观察睡眠数据？ | Jupyter、pandas 清理列名与标签，Seaborn 绘制两张散点图和聚类热图，pyecharts 生成按累计时长加权的桑基图。保留了 [Notebook](20231119.ipynb) 和原始输出。 |
| 2026 年 12 月 · 交互版 | 怎样看见重叠的记录，比较不同分组，并理解线宽的含义？ | Python 校验和打包数据，JavaScript 在浏览器重算统计量，SVG 绘制三张交互图，用 SVG 绘制水獭、标题字和手账图标。完成三语界面、年龄与性别筛选、键盘操作、筛选结果导出和离线测试。 |
| 2026 年 12 月 · 梦境手记 | 怎么看见梦和当天感受的联系？ | JavaScript 在本机生成三语提示、检索旧梦并按日汇总。可选 Web Crypto 加密和 JSON 备份。已用虚构记录测试，未验证心理评估效果。 |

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
- 个人模式与示例数据独立。未实现自动睡眠采集、设备接入或矩形树图，也未开展用户效果评测。

## 复现与维护

编辑 [src](src/) 中的 HTML、CSS 和 JavaScript，随后在项目根目录运行以下命令。构建仅使用 Python 3.9+ 标准库，读取已保存的 Notebook 输出，不执行旧单元格。

```sh
python3 build.py
python3 -m unittest discover -s tests -v
```

[build.py](build.py) 校验 Notebook 与 CSV 的 SHA-256、374 行顺序及三个字段，随后生成独立的 index.html。另有[浏览器测试](tests/browser.cjs)，环境已安装 Node.js、Playwright 与 Chrome 时可运行 `node tests/browser.cjs`。测试覆盖 5 种窗口宽度、三种语言、12 种筛选组合、两种流量单位、键盘选择与 CSV 下载。


个人模式测试使用模拟文件，未使用真实健康档案。 Node.js 22+ · Chrome · Playwright

```sh
node tests/apple.cjs
node tests/personal-data.cjs
node tests/diary.cjs
node tests/dream-lens.cjs
node tests/dream-store.cjs
node tests/dream-patterns.cjs
node tests/dream.cjs
```
