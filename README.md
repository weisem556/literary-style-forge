# 文屿 WENYU · Literary Style Forge

把文学作品的文笔学成可复用的写作能力：从素材中蒸馏文笔指纹，给出三种风格方向，逐段写作与确认，再由多位文学家视角进行圆桌点评，最后形成成稿、风格报告与版权边界说明。

这是一个可安装的写作 Skill，包含完整工作流、24 位文学家风格卡、5 种文体、8 个文笔维度和 12 项指纹指标。数据与脚本均随包提供，不依赖网页服务。

## 主要能力

- **文笔指纹蒸馏**：分析句长、节奏、意象、用词、对话、情绪与收束等可观察特征。
- **三种风格建议**：根据文体、主题、情绪和偏好生成三个方向，由写作者选择。
- **逐段写作**：每次只推进一段，在确认、重写、按点评修改或更换风格后再继续。
- **圆桌点评**：从主笔、对照和文体把关视角指出具体词句与可执行修改。
- **风格报告与版权边界**：区分学习写法与复制原文，记录所用风格和修改过程。

## 安装

需要 Node.js。下载仓库或 Release 中的 ZIP 后，将内容解压到 CodeArts Doer Skills 目录：

- 项目级：`.codeartsdoer/skills/literary-style-forge/`
- 用户级：`C:\Users\<用户名>\.codeartsdoer\skills\literary-style-forge\`

ZIP 根目录直接包含 `SKILL.md`，可直接导入。

## 使用

在支持 Skills 的环境中提出“学某位作家的文笔写作”“给我三种文风”“每写一段让我确认”等需求，或直接使用随包脚本：

```powershell
Get-Content .\sample.txt -Raw | node scripts/distill_style.js
node scripts/recommend_styles.js --genre essay --topic "雨夜旧事" --mood "克制的怀念" --preference 克制
```

运行数据与脚本校验：

```powershell
node scripts/validate_data.js
node --check scripts/distill_style.js
node --check scripts/recommend_styles.js
node --check scripts/validate_data.js
```

## 包内文档

- [SKILL.md](SKILL.md)：完整工作流、触发方式、输出格式与使用边界
- [EXTENDING.md](EXTENDING.md)：扩展文学家、文体、维度和点评视角
- [CHANGELOG.md](CHANGELOG.md)：版本记录
- [references/](references/)：结构化数据、方法说明与版权指引
- [scripts/](scripts/)：风格蒸馏、推荐与数据校验脚本

## 使用原则

本 Skill 学习的是节奏、意象、词语质地、叙事视角、结构、对话和收束等写法，不复制受版权保护的作品原文。文学家点评是基于公开作品风格的创作性归纳，不代表文学家本人言论。
