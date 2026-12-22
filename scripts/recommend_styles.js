#!/usr/bin/env node
/* ============================================================
   文屿 · 三种风格建议器（自包含，无第三方依赖）
   ------------------------------------------------------------
   用法：
     node recommend_styles.js --genre essay --topic "雨夜旧事" --mood "克制的怀念" --preference 克制
     node recommend_styles.js --genre novel --mood 压抑 --preference 冷峻 --markdown
     node recommend_styles.js --list

   参数：
     --genre        novel | essay | letter | copy | review（默认 essay）
     --topic        题目 / 一句话主题
     --mood         情绪基调
     --preference   克制 | 浓烈 | 诗意 | 冷峻 | 幽默 | 温暖（默认 克制）
     --who --where --thing   人物 / 场景 / 关键物件（用于生成样段）
     --paragraphs   段数（默认按文体）
     --chars        每段字数（默认按文体）
     --markdown     输出 Markdown（默认 JSON）

   输出：3 个方案，包含 lead / support / recipe / why / risk / sample。
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const REF_DIR = path.resolve(__dirname, '..', 'references');
const WRITERS = JSON.parse(fs.readFileSync(path.join(REF_DIR, 'writers.json'), 'utf8')).writers;
const GENRES = JSON.parse(fs.readFileSync(path.join(REF_DIR, 'genres.json'), 'utf8')).genres;

const PREFERENCE_POOL = {
  '克制': ['shencongwen', 'wangzengqi', 'yuhua', 'acheng', 'hemingway', 'chekhov'],
  '浓烈': ['zhangailing', 'moyan', 'yudafu', 'marquez'],
  '幽默': ['laoshe', 'wangxiaobo', 'qianzhongshu', 'liangshiqiu'],
  '诗意': ['zhuziqing', 'kawabata', 'woolf', 'shitiesheng'],
  '冷峻': ['luxun', 'yuhua', 'acheng', 'kafka', 'hemingway'],
  '温暖': ['wangzengqi', 'chizijian', 'fengzikai', 'wanganyi', 'shencongwen']
};

const GENRE_POOL = {
  novel: ['zhangailing', 'yuhua', 'shencongwen', 'moyan', 'laoshe', 'kafka', 'marquez'],
  essay: ['wangzengqi', 'shencongwen', 'zhuziqing', 'liangshiqiu', 'shitiesheng', 'chizijian'],
  letter: ['yudafu', 'zhuziqing', 'xiaohong', 'woolf', 'kawabata'],
  copy: ['wangxiaobo', 'laoshe', 'qianzhongshu', 'liangshiqiu'],
  review: ['luxun', 'wangxiaobo', 'qianzhongshu', 'chekhov']
};

const RISK_NOTES = {
  luxun: '容易写成骂人：冷是冷的，但别只剩刻薄，要让人看见被讽刺者的可怜。',
  laoshe: '京味腔调容易盖过内容：先把事情写扎实，再让它好笑。',
  shencongwen: '景写多了会散：每段景都要落到一个人身上。',
  zhangailing: '比喻容易用力过猛：新奇的比喻一段一个就够。',
  wangzengqi: '淡不等于没味：细节要具体，否则会变成流水账。',
  xiaohong: '散文化容易散：重复要有节奏，不能真乱。',
  qianzhongshu: '聪明话太多会挡路：比喻要为人物服务，不要炫技。',
  zhuziqing: '容易写成作文腔：把形容词减半，把感受往后放。',
  liangshiqiu: '闲话容易飘：每段要有一个具体的小事兜住。',
  fengzikai: '温软容易腻：留一点不圆满，别把道理说满。',
  yudafu: '感伤容易过头：情绪要有起伏，不能一直往下沉。',
  wangxiaobo: '俏皮容易油：笑点要长在事情上，别硬抖机灵。',
  yuhua: '冷静容易冷到底：克制不等于没有温度，细节里要有人。',
  moyan: '感官容易堆砌：浓烈之中要留一条清晰的线。',
  acheng: '极简容易空：省的是字，不是信息，动作要准。',
  wanganyi: '细密容易碎：细节再多，也要有一条人物关系的主线。',
  shitiesheng: '哲思容易说教：问题要真，答案要晚一点来。',
  chizijian: '温情容易甜：暖要藏在冷里，别直接撒糖。',
  hemingway: '克制容易枯：水下要有东西，删的是解释不是内容。',
  chekhov: '含蓄容易没劲：小事要选得准，结尾可以不解决但要留钩。',
  marquez: '魔幻容易乱：奇迹要用家常口气讲，细节要具体。',
  kafka: '荒诞容易玄：前提越荒诞，日常逻辑越要认真。',
  kawabata: '唯美容易空：美要落在一个具体的动作或物件上。',
  woolf: '意识流容易绕：念头可以飘，但每段要有一个落点。'
};

function arg(name, fallback) {
  const i = process.argv.indexOf('--' + name);
  return i >= 0 && process.argv[i + 1] && process.argv[i + 1].indexOf('--') !== 0 ? process.argv[i + 1] : fallback;
}

function findById(list, id) {
  for (let i = 0; i < list.length; i += 1) if (list[i].id === id) return list[i];
  return null;
}

function fillTemplate(tpl, ctx) {
  return String(tpl)
    .replace(/\{who\}/g, ctx.who || '那个人')
    .replace(/\{where\}/g, ctx.where || '那条街')
    .replace(/\{thing\}/g, ctx.thing || '旧物')
    .replace(/\{mood\}/g, ctx.mood || '说不清的情绪')
    .replace(/\{action\}/g, '看了一眼');
}

function makeSample(writer, ctx, chars) {
  const models = (writer.sentenceModels || []).map((s) => fillTemplate(s, ctx));
  const extensions = [
    (ctx.who || '那个人') + '没有急着说话，先把手里的' + (ctx.thing || '旧物') + '放稳。',
    (ctx.where || '那条街') + '的光一点点挪过去，照见了桌角的一道旧痕。',
    '这中间隔了多少年，谁也说不清。'
  ];
  let text = '';
  for (let i = 0; i < models.length; i += 1) {
    text += models[i];
    if (text.length >= chars * 0.75) break;
  }
  let gi = 0;
  while (text.length < chars * 0.75 && gi < extensions.length) {
    text += extensions[gi];
    gi += 1;
  }
  return text;
}

function buildPlans(input) {
  const genre = GENRES[input.genre] || GENRES.essay;
  const prefPool = PREFERENCE_POOL[input.preference] || PREFERENCE_POOL['克制'];
  const genrePool = GENRE_POOL[input.genre] || GENRE_POOL.essay;
  const picks = [];

  function push(writer, label) {
    if (!writer || picks.length >= 3) return;
    if (picks.some((p) => p.lead.id === writer.id)) return;
    const support = genrePool.filter((id) => id !== writer.id)
      .map((id) => findById(WRITERS, id)).filter(Boolean).slice(0, 2);
    picks.push({
      id: 'plan-' + (picks.length + 1),
      title: label,
      lead: { id: writer.id, name: writer.name, oneLine: writer.oneLine },
      support: support.map((w) => ({ id: w.id, name: w.name, oneLine: w.oneLine })),
      writerIds: [writer.id].concat(support.map((w) => w.id)),
      recipe: [
        writer.craft.rhythm[0],
        writer.craft.imagery[0],
        writer.craft.diction[0],
        writer.craft.emotion[0]
      ],
      why: '你的需求是「' + (input.mood || '未指定情绪') + '」，文体是「' + genre.name +
        '」。' + writer.name + '擅长' + writer.bestFor.slice(0, 2).join('、') +
        '；其「' + writer.oneLine + '」与这个方向最贴近。',
      risk: RISK_NOTES[writer.id] || '任何风格都怕用力过猛：先写具体的事，再谈风格。',
      sample: makeSample(writer, input, input.chars)
    });
  }

  push(findById(WRITERS, prefPool[0]), '方案一 · 贴着情绪走');
  push(findById(WRITERS, genrePool[0]), '方案二 · 文体优先');
  const contrasts = ['luxun', 'zhangailing', 'wangzengqi', 'yuhua', 'wangxiaobo', 'shencongwen', 'kawabata', 'acheng'];
  let contrast = null;
  for (let i = 0; i < contrasts.length; i += 1) {
    const w = findById(WRITERS, contrasts[i]);
    if (w && !picks.some((p) => p.lead.id === w.id)) { contrast = w; break; }
  }
  push(contrast, '方案三 · 换一种距离');

  return { genre: genre.name, genreId: genre.id, plans: picks };
}

function toMarkdown(result) {
  const lines = ['# 三种风格建议（' + result.genre + '）', ''];
  result.plans.forEach((p) => {
    lines.push('## ' + p.title);
    lines.push('');
    lines.push('- 主笔：' + p.lead.name + '（' + p.lead.oneLine + '）');
    lines.push('- 对照：' + p.support.map((w) => w.name).join('、'));
    lines.push('- 文笔配方：' + p.recipe.join('｜'));
    lines.push('- 为什么适合：' + p.why);
    lines.push('- 风险提醒：' + p.risk);
    lines.push('');
    lines.push('> 样段（原创，仅供感受）：' + p.sample);
    lines.push('');
  });
  lines.push('> 文风为对公开作品风格的创作性归纳，非文学家本人言论。');
  return lines.join('\n');
}

function main() {
  if (process.argv.indexOf('--list') >= 0) {
    console.log('文体：' + Object.keys(GENRES).join(' / '));
    console.log('偏好：' + Object.keys(PREFERENCE_POOL).join(' / '));
    console.log('文学家：' + WRITERS.map((w) => w.id + '=' + w.name).join('，'));
    return;
  }
  const genre = arg('genre', 'essay');
  const input = {
    genre: GENRES[genre] ? genre : 'essay',
    topic: arg('topic', ''),
    mood: arg('mood', ''),
    preference: arg('preference', '克制'),
    who: arg('who', ''),
    where: arg('where', ''),
    thing: arg('thing', ''),
    paragraphs: parseInt(arg('paragraphs', String((GENRES[genre] || GENRES.essay).defaults.paragraphs)), 10),
    chars: parseInt(arg('chars', String((GENRES[genre] || GENRES.essay).defaults.charsPerPara)), 10)
  };
  const result = buildPlans(input);
  if (process.argv.indexOf('--markdown') >= 0) {
    process.stdout.write(toMarkdown(result) + '\n');
  } else {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
  }
}

if (require.main === module) {
  main();
}

module.exports = { buildPlans, PREFERENCE_POOL, GENRE_POOL };