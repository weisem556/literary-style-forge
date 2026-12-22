#!/usr/bin/env node
/* ============================================================
   文屿 · Skill 数据校验（自包含，无第三方依赖）
   ------------------------------------------------------------
   用法：
     node validate_data.js
     node validate_data.js --verbose

   校验：
     - writers.json：数量 ≥ 20、id 唯一、必填字段、八维完整、
       点评视角、来源声明、句子模板
     - genres.json：至少 5 种文体、角色与默认值完整
     - dimensions.json：恰好 8 维、12 个指纹指标
     - roundtable.json：三视角、24 位点评卡、免责声明
   ============================================================ */
'use strict';

const fs = require('fs');
const path = require('path');

const REF_DIR = path.resolve(__dirname, '..', 'references');
const verbose = process.argv.indexOf('--verbose') >= 0;

const errors = [];
let checks = 0;

function check(name, fn) {
  checks += 1;
  try {
    fn();
  } catch (e) {
    errors.push(name + ' → ' + (e && e.message ? e.message : e));
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg || '断言失败');
}

function assertArray(value, min, label) {
  assert(Array.isArray(value), label + ' 不是数组');
  assert(value.length >= min, label + ' 数量不足：' + value.length + ' < ' + min);
}

function readJSON(name) {
  return JSON.parse(fs.readFileSync(path.join(REF_DIR, name), 'utf8'));
}

const writersData = readJSON('writers.json');
const genresData = readJSON('genres.json');
const dimsData = readJSON('dimensions.json');
const roundData = readJSON('roundtable.json');

const WRITERS = writersData.writers || [];
const GENRES = genresData.genres || {};
const DIMS = dimsData.dimensions || [];
const METRICS = dimsData.fingerprintMetrics || [];
const ROUND = roundData.roundtable || {};

check('writers：数量 ≥ 20', () => {
  assert(WRITERS.length >= 20, '只有 ' + WRITERS.length + ' 位');
});

check('writers：id 唯一', () => {
  const ids = WRITERS.map((w) => w.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert(dup.length === 0, '重复 id：' + dup.join(','));
});

check('writers：必填字段与八维完整', () => {
  const required = ['id', 'name', 'en', 'region', 'era', 'school', 'tags', 'oneLine', 'summary',
    'craft', 'signature', 'bestFor', 'avoidFor', 'learnFrom', 'reviewLens', 'sentenceModels',
    'lexicon', 'sourceNote'];
  const dims = DIMS.map((d) => d.key);
  WRITERS.forEach((w) => {
    required.forEach((k) => {
      assert(w[k] !== undefined && w[k] !== null && w[k] !== '', w.id + ' 缺字段 ' + k);
    });
    assertArray(w.tags, 1, w.id + '.tags');
    assertArray(w.signature, 1, w.id + '.signature');
    assertArray(w.bestFor, 1, w.id + '.bestFor');
    assertArray(w.avoidFor, 1, w.id + '.avoidFor');
    assertArray(w.learnFrom, 1, w.id + '.learnFrom');
    assertArray(w.lexicon, 2, w.id + '.lexicon');
    assert(Array.isArray(w.sentenceModels) && w.sentenceModels.length >= 2, w.id + '.sentenceModels 不足');
    dims.forEach((k) => {
      const v = w.craft[k];
      if (k === 'viewpoint') assert(typeof v === 'string' && v.length >= 4, w.id + '.craft.viewpoint 过短');
      else assertArray(v, 1, w.id + '.craft.' + k);
    });
    assert(w.reviewLens.focus && w.reviewLens.focus.length >= 2, w.id + '.reviewLens.focus 不足');
    assert(w.reviewLens.ask && w.reviewLens.ask.length >= 2, w.id + '.reviewLens.ask 不足');
  });
});

check('writers：来源声明与不伪造原话', () => {
  WRITERS.forEach((w) => {
    assert(w.quote === undefined || w.quote === null, w.id + ' 不应包含 quote');
    assert(/非.*原话|创作性归纳|风格归纳|译笔/.test(w.sourceNote), w.id + ' 缺少来源声明');
  });
});

check('writers：中国与外国两类都存在', () => {
  assert(WRITERS.some((w) => w.region === '中国'), '缺中国文学家');
  assert(WRITERS.some((w) => w.region === '外国'), '缺外国文学家');
  WRITERS.filter((w) => w.region === '外国').forEach((w) => {
    assert(/译笔|译文/.test(w.school + w.summary + w.sourceNote), w.id + ' 外国作家需标注译笔影响');
  });
});

check('genres：至少 5 种且字段完整', () => {
  const ids = Object.keys(GENRES);
  assert(ids.length >= 5, '只有 ' + ids.length + ' 种文体');
  ids.forEach((gid) => {
    const g = GENRES[gid];
    assert(g.id === gid, gid + ' id 不一致');
    assert(g.name && g.en && g.desc, gid + ' 基本字段缺失');
    assertArray(g.structure, 3, gid + '.structure');
    assertArray(g.roles, 3, gid + '.roles');
    g.roles.forEach((r, i) => {
      assert(r.id && r.name && r.goal, gid + '.roles[' + i + '] 字段缺失');
    });
    assert(g.defaults && g.defaults.paragraphs >= 2, gid + ' 默认段数异常');
    assert(g.defaults && g.defaults.charsPerPara >= 60, gid + ' 默认字数异常');
    assertArray(g.styleHints, 2, gid + '.styleHints');
  });
});

check('dimensions：恰好 8 维', () => {
  assert(DIMS.length === 8, '维度数：' + DIMS.length);
  ['rhythm', 'imagery', 'diction', 'viewpoint', 'structure', 'dialogue', 'emotion', 'ending']
    .forEach((k) => assert(DIMS.some((d) => d.key === k), '缺维度 ' + k));
});

check('fingerprintMetrics：12 个指标', () => {
  assert(METRICS.length === 12, '指标数：' + METRICS.length);
  METRICS.forEach((m) => {
    assert(m.key && m.name && m.unit && m.desc, m.key + ' 字段缺失');
  });
});

check('roundtable：三视角与免责声明', () => {
  assert(ROUND.selection && ROUND.selection.length === 3, '三视角缺失');
  assert(/创作性归纳/.test(ROUND.disclaimer || ''), '缺少免责声明');
  assert(roundData.lenses && roundData.lenses.length === WRITERS.length, '点评卡数量与文学家不一致');
});

const result = {
  ok: errors.length === 0,
  checks,
  writers: {
    total: WRITERS.length,
    china: WRITERS.filter((w) => w.region === '中国').length,
    foreign: WRITERS.filter((w) => w.region === '外国').length
  },
  genres: Object.keys(GENRES).length,
  dimensions: DIMS.length,
  metrics: METRICS.length,
  errors
};

if (verbose) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log('文屿 Skill 数据校验：' + checks + ' 项检查，' + errors.length + ' 项失败');
  console.log('文学家 ' + result.writers.total + ' 位（中国 ' + result.writers.china +
    ' / 外国 ' + result.writers.foreign + '），文体 ' + result.genres + ' 种，维度 ' + result.dimensions + ' 个');
  errors.forEach((e) => console.log('  ✗ ' + e));
  if (!errors.length) console.log('全部通过 ✓');
}

if (errors.length) process.exit(1);

module.exports = result;