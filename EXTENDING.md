# 扩展指南（EXTENDING）

> 原则：**数据驱动**。增内容先改 JSON，再同步 `wenyu/seed.js`，最后跑校验。
> 数据流向：`wenyu/seed.js`（站点源数据） → `node wenyu/export-skill-data.js` → `references/*.json|md`
> 注意：以 `wenyu/seed.js` 为准；直接改 references 会在下次导出时被覆盖。

## 一、目录与职责

```text
.codeartsdoer/skills/literary-style-forge/
  SKILL.md                    流程、铁律、工作流（不放大表）
  manifest.json               版本、数据源、脚本、扩展点
  CHANGELOG.md                版本记录
  EXTENDING.md                本文件
  references/
    writers.json              文学家卡（机器可读，24 位）
    writers.md                文学家卡（人读索引，按中国/外国分组）
    genres.json               5 种文体：结构、段落角色、默认值、指纹参考
    dimensions.json           文笔八维 + 12 个指纹指标 + 圆桌规则
    roundtable.json           圆桌规则 + 24 位点评视角
    style-dimensions.md       八维与指纹的读法、改法
    review-roundtable.md      圆桌机制、点评焦点、综合模板
    workflow-templates.md     需求卡、风格建议单、逐段询问话术、修订记录
    sourcing-and-copyright.md 公版/在版权边界与引用格式
  scripts/
    distill_style.js          自包含文笔指纹分析器
    recommend_styles.js       自包含三种风格建议器
    validate_data.js          数据校验
```

## 二、新增一位文学家

1. 在 `wenyu/seed.js` 的 `WRITERS` 数组追加一张卡，字段：
   `id`（kebab-case）、`name`、`en`、`region`（中国/外国）、`era`、`school`、`tags`、`oneLine`、
   `summary`、`craft`（八维）、`signature`、`bestFor`、`avoidFor`、`learnFrom`、
   `reviewLens {focus[], ask[]}`、`sentenceModels[]`（含 `{who}/{where}/{thing}/{mood}` 占位符）、
   `lexicon[]`、`sourceNote`（必须写明「创作性归纳 / 非本人原话 / 不含原文」）。
2. 若为外国作家，`school` 或 `summary` 必须标注「译笔 / 译文」影响。
3. 跑 `node wenyu/export-skill-data.js` 重新导出 references。
4. 跑 `node wenyu/validate.js` 与 `node .codeartsdoer/skills/literary-style-forge/scripts/validate_data.js`。
5. 不要写 `quote` 字段，不要写作品原句。

## 三、新增一种文体

1. 在 `wenyu/seed.js` 的 `GENRES` 增加条目：`id`、`name`、`en`、`desc`、`structure[]`、
   `roles[]`（每项 `id/name/goal`）、`defaults {paragraphs, charsPerPara}`、`styleHints[]`、
   `fingerprint {avgSentenceLength:[min,max], metaphorDensity:[min,max], dialogueRate:[min,max]}`。
2. 重新导出 references，跑两份校验。
3. 在 SKILL.md 的「工作流」第 3 步补一条结构说明（小说/散文/书信/文案/评论之外的新文体）。

## 四、新增文笔维度或指纹指标

1. 维度：改 `wenyu/seed.js` 的 `DIMENSIONS`（key/name/desc/hint），同步所有文学家卡的 `craft` 增加对应字段。
2. 指标：改 `FINGERPRINT_METRICS`（key/name/unit/desc），并同步 `wenyu/engine.js` 的 `analyzeText` 计算与 `scripts/distill_style.js` 的统计。
3. 重新导出 references，跑校验。

## 五、同步约定

- **以 `wenyu/seed.js` 为准**。站点与 Skill 共用同一份数据；改一处必须两边同步（重新导出）。
- `wenyu/README.md` 的文学家数量、文体数量由导出脚本与页面动态显示；若数量变化，README 文案中的「24 位」「5 种」等写死数字也要同步改。
- 校验脚本 `scripts/validate_data.js` 会检查 count、id 唯一、八维完整、点评视角、来源声明；`wenyu/validate.js` 还会跑引擎纯函数测试。

## 六、TODO（后续可扩展）

- [ ] 增加更多文学家（如现代诗、戏剧、科幻方向），同时补对应点评视角。
- [ ] 增加「多作家混写」模式：主笔 + 副笔按段落轮换，支持权重。
- [ ] 增加「续写 / 改写用户已有段落」的专用流程与模板。
- [ ] 增加英文文笔指标（Word count / sentence length / dialogue ratio）以支持英文写作。
- [ ] 把 `recommend_styles.js` 的偏好池与 `wenyu/engine.js` 的 `PREFERENCE_POOL` 抽成同一份配置，避免两处维护。

## 七、上架前自检

```bash
node .codeartsdoer/skills/literary-style-forge/scripts/validate_data.js
node --check .codeartsdoer/skills/literary-style-forge/scripts/distill_style.js
node --check .codeartsdoer/skills/literary-style-forge/scripts/recommend_styles.js
node --check .codeartsdoer/skills/literary-style-forge/scripts/validate_data.js
node wenyu/validate.js
```