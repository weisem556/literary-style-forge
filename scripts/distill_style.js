#!/usr/bin/env node
/* ============================================================
   文屿 · 文笔指纹分析器（自包含，无第三方依赖）
   ------------------------------------------------------------
   用法：
     node distill_style.js --file 素材.txt
     node distill_style.js --file 素材.txt --pretty
     echo "一段文字" | node distill_style.js
     node distill_style.js --file 素材.txt > fingerprint.json

   输出：JSON
     { ok, charCount, sentenceCount, fingerprint, tags, mood, pace, evidence }

   说明：只做字面统计，不保存原文；用于判断文笔的节奏、意象、对话与
        口语程度，不构成文学评价。
   ============================================================ */
'use strict';

const fs = require('fs');

const CLASSICAL_WORDS = ['之', '其', '乃', '遂', '亦', '矣', '焉', '哉', '乎', '大抵', '未尝', '然而',
  '于是', '而后', '而已', '罢了', '竟', '颇', '甚', '殊'];
const ORAL_WORDS = ['吧', '呢', '啊', '嘛', '呗', '咋', '啥', '甭', '咱', '您', '挺', '特别', '其实',
  '真的', '得嘞', '唠', '呀', '哦', '咯'];
const COLOR_WORDS = ['红', '橙', '黄', '绿', '青', '蓝', '紫', '黑', '白', '灰', '金', '银', '暗', '亮'];
const SENSE_WORDS = ['香', '臭', '腥', '甜', '苦', '涩', '响', '静', '吵', '喊', '叫', '冷', '热',
  '凉', '暖', '软', '硬', '湿', '干', '粗糙', '滑', '烫', '冰'];

function splitSentences(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .split(/[。！？!?；;\n]+/)
    .map((s) => s.replace(/[「」“”"'《》〈〉（）()【】[\],，、：:…—\-\s]/g, '').trim())
    .filter((s) => s.length > 0);
}

function countOccurrences(text, words) {
  let total = 0;
  words.forEach((w) => {
    let idx = 0;
    while (true) {
      const found = text.indexOf(w, idx);
      if (found < 0) break;
      total += 1;
      idx = found + w.length;
    }
  });
  return total;
}

function extractQuoted(text) {
  let out = '';
  const re = /[「“]([^」”]*)[」”]/g;
  let m;
  while ((m = re.exec(text))) out += m[1];
  return out;
}

function round1(n) { return Math.round(n * 10) / 10; }

function analyze(text) {
  const raw = String(text || '');
  if (!raw.trim()) return { ok: false, error: '文本为空' };
  const sentences = splitSentences(raw);
  const plainChars = raw.replace(/[\s\u3000]/g, '').length;
  const charNoPunct = raw.replace(/[\s\u3000，。！？!?；;：:、,「」“”"'《》〈〉（）()【】[\]…—\-]/g, '').length;
  const sentenceCount = Math.max(1, sentences.length);
  const lens = sentences.map((s) => s.length);
  const avgLen = charNoPunct / sentenceCount;
  const shortCount = lens.filter((n) => n <= 8).length;
  const longCount = lens.filter((n) => n >= 30).length;
  const commaCount = (raw.match(/[，,]/g) || []).length;
  const metaphorCount = (raw.match(/像|好像|如同|犹如|仿佛|宛如|似的|好比|恰似/g) || []).length;
  const quotedChars = extractQuoted(raw).replace(/\s/g, '').length;
  const exclamationCount = (raw.match(/[！!]/g) || []).length;
  const questionCount = (raw.match(/[？?]/g) || []).length;
  const ellipsisCount = (raw.match(/……|\.\.\./g) || []).length;
  const per100 = (n) => (plainChars ? round1((n / plainChars) * 100) : 0);
  const rate = (n) => (sentenceCount ? Math.round((n / sentenceCount) * 100) : 0);

  const fingerprint = {
    avgSentenceLength: round1(avgLen),
    shortRate: rate(shortCount),
    longRate: rate(longCount),
    commaDensity: per100(commaCount),
    metaphorDensity: per100(metaphorCount),
    dialogueRate: plainChars ? Math.round((quotedChars / plainChars) * 100) : 0,
    classicalRate: per100(countOccurrences(raw, CLASSICAL_WORDS)),
    oralRate: per100(countOccurrences(raw, ORAL_WORDS)),
    sensoryRate: per100(countOccurrences(raw, COLOR_WORDS) + countOccurrences(raw, SENSE_WORDS)),
    exclamationRate: rate(exclamationCount),
    questionRate: rate(questionCount),
    ellipsisRate: per100(ellipsisCount)
  };

  const evidence = [];
  sentences.forEach((s) => {
    if (evidence.length >= 3) return;
    if (/[「“].+[」”]/.test(s) || /像|好像|仿佛|如同|犹如|宛如/.test(s) || /[，,].+[，,]/.test(s)) {
      evidence.push(s.length > 46 ? s.slice(0, 46) + '…' : s);
    }
  });

  const warm = countOccurrences(raw, ['暖', '热', '亮', '笑', '香', '甜', '春', '光']);
  const cold = countOccurrences(raw, ['冷', '凉', '暗', '哭', '苦', '涩', '冬', '灰']);
  const mood = warm > cold + 1 ? '偏暖' : cold > warm + 1 ? '偏冷' : '中性';
  const pace = avgLen <= 14 ? '快而短' : avgLen >= 26 ? '缓而长' : '中等';
  const tags = [];
  if (avgLen <= 14) tags.push('短句利落');
  if (avgLen >= 26) tags.push('长句绵密');
  if (fingerprint.metaphorDensity >= 2) tags.push('比喻密集');
  else if (fingerprint.metaphorDensity <= 0.5) tags.push('白描为主');
  if (fingerprint.dialogueRate >= 20) tags.push('对话驱动');
  if (fingerprint.oralRate >= 1.5) tags.push('口语鲜活');
  if (fingerprint.classicalRate >= 2) tags.push('文言雅致');
  if (fingerprint.sensoryRate >= 3) tags.push('感官浓烈');
  if (fingerprint.exclamationRate <= 3 && fingerprint.questionRate <= 6) tags.push('克制');
  if (!tags.length) tags.push('平实');

  return {
    ok: true,
    charCount: plainChars,
    sentenceCount,
    fingerprint,
    tags: Array.from(new Set(tags)).slice(0, 5),
    mood,
    pace,
    evidence
  };
}

function readInput() {
  const args = process.argv.slice(2);
  const fileIdx = args.indexOf('--file');
  if (fileIdx >= 0 && args[fileIdx + 1]) {
    return fs.readFileSync(args[fileIdx + 1], 'utf8');
  }
  return fs.readFileSync(0, 'utf8');
}

function main() {
  const pretty = process.argv.indexOf('--pretty') >= 0;
  let text = '';
  try {
    text = readInput();
  } catch (e) {
    console.error('读取输入失败：' + e.message);
    process.exit(1);
  }
  const result = analyze(text);
  if (!result.ok) {
    console.error(result.error);
    process.exit(1);
  }
  process.stdout.write(JSON.stringify(result, null, pretty ? 2 : 0) + '\n');
}

if (require.main === module) {
  main();
}

module.exports = { analyze, splitSentences, countOccurrences };