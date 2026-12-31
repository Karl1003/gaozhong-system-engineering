function round2(value) {
  return Math.round(value * 100) / 100;
}

function normalizeFill(value) {
  return String(value == null ? '' : value)
    .trim()
    .replace(/\$/g, '')
    .replace(/\s+/g, '')
    .toLowerCase();
}

function normalizeLetters(value) {
  const letters = Array.from(new Set(String(value == null ? '' : value).toUpperCase().replace(/[^A-Z]/g, '').split('')));
  letters.sort();
  return letters.join('');
}

export function gradeOne(question, rawAnswer) {
  const mode = question.scoringMode;
  const max = Number(question.maxScore) || 0;
  const value = rawAnswer == null ? '' : rawAnswer;
  const base = {
    id: question.id,
    n: question.n,
    mode,
    max,
    auto: true,
    score: 0,
    correct: false,
    partial: false,
    verdict: 'wrong',
    answer: mode === 'self-eval' ? '' : (question.answer || '')
  };
  if (mode === 'self-eval') {
    return { ...base, auto: false, verdict: 'self-eval', answered: String(value).trim().length > 0 };
  }
  if (mode === 'single-exact') {
    const selected = normalizeLetters(value);
    const answer = normalizeLetters(question.answer);
    const correct = selected === answer;
    return {
      ...base,
      selected,
      answer,
      correct,
      score: correct ? max : 0,
      verdict: correct ? 'correct' : (selected ? 'wrong' : 'blank')
    };
  }
  if (mode === 'multi-exact') {
    const selected = normalizeLetters(value);
    const answer = normalizeLetters(question.answer);
    const correct = Boolean(selected) && selected === answer;
    return {
      ...base,
      selected,
      answer,
      correct,
      score: correct ? max : 0,
      verdict: correct ? 'correct' : (selected ? 'wrong' : 'blank')
    };
  }
  if (mode === 'multi-partial-v1') {
    const selected = normalizeLetters(value);
    const answer = normalizeLetters(question.answer);
    const correct = selected === answer;
    const hasWrong = selected.split('').some((letter) => !answer.includes(letter));
    if (!selected) return { ...base, selected, answer, correct, verdict: 'blank' };
    if (correct) return { ...base, selected, answer, correct, score: max, verdict: 'correct' };
    if (!hasWrong && answer.length) {
      return {
        ...base,
        selected,
        answer,
        correct,
        partial: true,
        score: round2(max * selected.length / answer.length),
        verdict: 'partial'
      };
    }
    return { ...base, selected, answer, verdict: 'wrong' };
  }
  if (mode === 'fill-normalized') {
    const normalized = normalizeFill(value);
    const accepted = (question.acceptedAnswers && question.acceptedAnswers.length ? question.acceptedAnswers : [question.answer]).map(normalizeFill);
    const correct = Boolean(normalized) && accepted.includes(normalized);
    return {
      ...base,
      selected: normalized,
      answer: question.answer || '',
      correct,
      score: correct ? max : 0,
      verdict: correct ? 'correct' : (normalized ? 'wrong' : 'blank')
    };
  }
  return { ...base, auto: false, verdict: 'unknown' };
}

export function gradeAll(pack, answers) {
  const questions = pack && Array.isArray(pack.questions) ? pack.questions : [];
  const items = [];
  const weak = new Map();
  const wrongIds = [];
  const partialIds = [];
  const blankIds = [];
  let objectiveCount = 0;
  let objectiveMax = 0;
  let subjectiveMax = 0;
  let autoScore = 0;
  let correctCount = 0;
  for (const question of questions) {
    const result = gradeOne(question, answers ? answers[question.id] : '');
    items.push(result);
    if (!result.auto) {
      subjectiveMax += result.max;
      continue;
    }
    objectiveCount += 1;
    objectiveMax += result.max;
    autoScore += result.score;
    if (result.correct) {
      correctCount += 1;
      continue;
    }
    if (result.verdict === 'blank') blankIds.push(question.id);
    else if (result.verdict === 'partial') partialIds.push(question.id);
    else wrongIds.push(question.id);
    const key = question.knowledge || '未标注知识点';
    const bucket = weak.get(key) || { knowledge: key, lost: 0, count: 0 };
    bucket.lost += result.max - result.score;
    bucket.count += 1;
    weak.set(key, bucket);
  }
  const reviewIds = items.filter((item) => item.auto && !item.correct).map((item) => item.id);
  const weakList = Array.from(weak.values()).sort((a, b) => b.lost - a.lost || b.count - a.count);
  return {
    items,
    objectiveCount,
    objectiveMax,
    autoScore: round2(autoScore),
    subjectiveMax,
    correctCount,
    wrongIds,
    partialIds,
    blankIds,
    reviewIds,
    weakList
  };
}

export function clientGradeSource() {
  return [round2, normalizeFill, normalizeLetters, gradeOne, gradeAll].map((fn) => fn.toString()).join('\n');
}
