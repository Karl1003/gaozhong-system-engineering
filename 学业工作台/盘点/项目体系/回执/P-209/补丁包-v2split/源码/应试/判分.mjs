export function gradeOne(question, rawAnswer) {
  function normFill(value) {
    return String(value == null ? '' : value).trim().replace(/\$/g, '').replace(/\s+/g, '').toLowerCase();
  }
  function sortLetters(value) {
    var chars = String(value == null ? '' : value).toUpperCase().replace(/[^A-Z]/g, '').split('');
    var seen = {};
    var out = [];
    for (var i = 0; i < chars.length; i++) {
      if (!seen[chars[i]]) { seen[chars[i]] = true; out.push(chars[i]); }
    }
    out.sort();
    return out.join('');
  }
  var mode = question.scoringMode;
  var max = Number(question.maxScore) || 0;
  var value = rawAnswer == null ? '' : rawAnswer;
  var base = { id: question.id, n: question.n, mode: mode, max: max, auto: true, score: 0, correct: false, partial: false, verdict: 'wrong', answer: mode === 'self-eval' ? '' : (question.answer || '') };
  if (mode === 'self-eval') {
    base.auto = false;
    base.verdict = 'self-eval';
    base.answered = String(value).trim().length > 0;
    return base;
  }
  if (mode === 'single-exact') {
    var single = sortLetters(value);
    base.selected = single;
    base.answer = sortLetters(question.answer);
    base.correct = single === base.answer;
    base.score = base.correct ? max : 0;
    base.verdict = base.correct ? 'correct' : (single ? 'wrong' : 'blank');
    return base;
  }
  if (mode === 'multi-partial-v1') {
    var selected = sortLetters(value);
    var correct = sortLetters(question.answer);
    var hasWrong = false;
    for (var i = 0; i < selected.length; i++) {
      if (correct.indexOf(selected[i]) < 0) hasWrong = true;
    }
    base.selected = selected;
    base.answer = correct;
    base.correct = selected === correct;
    if (!selected) {
      base.verdict = 'blank';
    } else if (selected === correct) {
      base.score = max;
      base.verdict = 'correct';
    } else if (!hasWrong) {
      base.score = Math.round(max * selected.length / correct.length * 100) / 100;
      base.partial = true;
      base.verdict = 'partial';
    } else {
      base.verdict = 'wrong';
    }
    return base;
  }
  if (mode === 'fill-normalized') {
    var normalized = normFill(value);
    var accepted = (question.acceptedAnswers && question.acceptedAnswers.length ? question.acceptedAnswers : [question.answer]).map(normFill);
    base.selected = normalized;
    base.answer = question.answer || '';
    base.correct = !!normalized && accepted.indexOf(normalized) >= 0;
    base.score = base.correct ? max : 0;
    base.verdict = base.correct ? 'correct' : (normalized ? 'wrong' : 'blank');
    return base;
  }
  base.auto = false;
  base.verdict = 'unknown';
  return base;
}

export function gradeAll(pack, answers) {
  var list = pack && pack.questions ? pack.questions : [];
  var items = [];
  var autoScore = 0;
  var objectiveMax = 0;
  var subjectiveMax = 0;
  var objectiveCount = 0;
  var correctCount = 0;
  var wrongIds = [];
  var partialIds = [];
  var blankIds = [];
  var weak = {};
  for (var i = 0; i < list.length; i++) {
    var q = list[i];
    var r = gradeOne(q, answers ? answers[q.id] : '');
    items.push(r);
    if (r.auto) {
      objectiveCount++;
      objectiveMax += r.max;
      autoScore += r.score;
      if (r.correct) {
        correctCount++;
      } else {
        if (r.verdict === 'blank') blankIds.push(q.id);
        else if (r.verdict === 'partial') partialIds.push(q.id);
        else wrongIds.push(q.id);
        var key = q.knowledge || '未标注知识点';
        if (!weak[key]) weak[key] = { knowledge: key, lost: 0, count: 0 };
        weak[key].lost += r.max - r.score;
        weak[key].count++;
      }
    } else {
      subjectiveMax += r.max;
    }
  }
  autoScore = Math.round(autoScore * 100) / 100;
  var weakList = Object.keys(weak).map(function (k) { return weak[k]; }).sort(function (a, b) {
    return b.lost - a.lost || b.count - a.count;
  });
  var reviewIds = [];
  var add = function (id) { if (reviewIds.indexOf(id) < 0) reviewIds.push(id); };
  for (var w = 0; w < wrongIds.length; w++) add(wrongIds[w]);
  for (var p = 0; p < partialIds.length; p++) add(partialIds[p]);
  for (var b = 0; b < blankIds.length; b++) add(blankIds[b]);
  return {
    items: items,
    objectiveCount: objectiveCount,
    objectiveMax: objectiveMax,
    autoScore: autoScore,
    subjectiveMax: subjectiveMax,
    correctCount: correctCount,
    wrongIds: wrongIds,
    partialIds: partialIds,
    blankIds: blankIds,
    reviewIds: reviewIds,
    weakList: weakList
  };
}

export function clientGradeSource() {
  return 'var gradeOne=' + gradeOne.toString() + ';var gradeAll=' + gradeAll.toString() + ';';
}
