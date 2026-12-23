# 舰历海图数据维护

在项目根目录运行 Node.js 18 或更新版本，无须安装依赖。日常只编辑 data/ 下的源 JSON 和相应图片。网页仍支持本地直接打开和 GitHub Pages 静态部署。

## 编辑已有资料

1. 参照 [企业号](ships/USA/enterprise.json) 的完整档案或 [约克城号](ships/USA/yorktown.json) 的基础档案修改文件。
2. 运行 `node tools/data.mjs build` 校验并生成页面。
3. 运行 `node tools/data.mjs check` 检查数据和生成结果是否同步。在浏览器中打开 index.html 核对页面。

## 批量追加

批次文件使用 UTF-8 JSON 对象。顶层可包含 countries、classes、locations、battles、ships 五个数组，省略不涉及的表。各数组元素与下面的源文件结构相同。ships 数组每项为一艘军舰的完整 JSON 对象。已有战役、地点、舰级和国家直接引用 ID，避免在批次中重复提交。

```sh
node tools/data.mjs preview batch.json
node tools/data.mjs import batch.json
node tools/data.mjs check
```

preview 在内存中处理整批数据，不写入文件。import 只追加，整批校验和页面渲染完成后才写入。重复 ID 会报错，修改已有记录请直接编辑源文件。文件系统故障可能导致部分写入，提交前应检查版本差异。脚本不推送仓库。

## 数据关系

| 文件 | 内容 |
| --- | --- |
| countries.json | 国家目录 ID、海军中文名 name、英文简称 english |
| classes.json | 舰级 id、name、english、country、舰种 type、共同参数 specs |
| locations.json | 地点 id、name、kind、lon、lat。东经、北纬为正，使用十进制度 |
| battles.json | 战役 id、名称 name、地点 location、代表日期 date、地图等级 importance（必填整数，1 重大、2 重要、3 区域、4 局部，用于战役地图和军舰生涯）、可选时间轴简称 shortName、详细背景 background 与简版摘要 summary。可选 detail 包含起止日期 start、end，经过 course、结果 result、影响 impact 及 HTTPS 史料链接 source。代表日期须在该时段内 |
| ships/国家ID/舰船id.json | 每舰一份，国家由 classId 对应的舰级确定 |

舰船 id 使用小写英文开头，后续可用小写字母、数字、短横线。order 为从 0 起连续的展示次序。为兼容旧书签，保持已有编号不变，在末尾追加。name、english、hull、classId、years、summary 分别为舰名、原文名称、舷号、舰级 ID、服役年份展示文本和简介。无舷号用空字符串。文本字段使用纯文本，避免 HTML 特殊字符。没有来源的性能参数请留空，勿把单舰数据直接当作舰级通用参数。

events 按时间升序，每项二选一。引用公共战役的记录使用 battle 和 story，日期默认继承战役，也可单独指定本舰日期。非战役记录使用 location、date 和 story。日期格式为 YYYY.MM.DD。以下两条取自企业号。

```json
[
  {"location":"港","date":"1941.12.08","story":"袭击发生时，企业号正在从威克岛返航。次日晚间进入珍珠港，补给后再度出海。"},
  {"battle":"中","story":"企业号的俯冲轰炸机在上午重创日军加贺号与赤城号。下午，从企业号起飞的攻击机群又重创了飞龙号。"}
]
```

单舰同一事件键只能使用一次。重复到访同一港口时需为不同到访分配独立地点记录，坐标可相同。战役 ID 与非战役事件 ID 不得冲突。可选 damaged 标记受损，archiveStory 覆盖档案叙述。参战舰、同级舰和地图链接自动计算。

## 档案 profile

基础档案可使用空对象。stats、facts、refits 均为两列文本数组。heading、paragraphs、honors 分别为简介标题、段落数组和荣誉。specs 为参数名到文本的映射，按同名字段覆盖舰级值，note 记录出处和口径。historyTitle、battleTitle 为栏目标题。extra 使用日期、标题、内容三列，允许仅精确到年或月，不在地图上产生标记。

photos 按顺序记录 file、date、title、source、url。file 为仓库根目录下的相对图片路径，来源网址使用 HTTPS。cover 和 plans 使用从 0 开始的照片序号，调整顺序时同步更新。coverLabel 为封面说明。地图详情统一使用本舰封面，未指定时优先使用第一张非识别图照片，缺图时回退到舰影。sources 为来源名称与 HTTPS 网址两列。发布前人工复核历史事实、引文和图片授权。

## 生成结果和回归测试

- data/index.json 是检索目录。根目录 data.js 包含地图需要的列表、地点、战役和事件叙述，不含详细档案和相册。地图仍一次加载事件数据。
- tools/archive.template.html、archive.js 和 archive.css 组成公共模板。企业号保留 enterprise.html，其他页面使用 archive-舰船id.html。单舰档案数据随其页面加载。
- 生成物随源数据一并提交。旧的数字链接及企业号事件链接继续可用，新链接采用 index.html#vessel-舰船id/事件键。
- `node tools/test-data.mjs` 在临时目录用现有两舰重放导入，验证预览、数据拦截及生成结果一致性。
