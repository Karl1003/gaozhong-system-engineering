import { extractP209V11Drafts, makePendingReviewTask as makePendingBase, ACTIONABLE_REVIEW_STATUSES } from '../p209-v11-exam-bridge/extract-p209-v11-drafts.mjs';

export const SCHEMA = 'shouzhong/p200/p209-v12-exam-drafts/v0.1';
export const P209_V12_STORAGE_KEY = 'p209-v12-chem-exam-state-v1';
export const P209_V12_EXAM_ID = 'p209-v12-chem-exam-20261230';
export { ACTIONABLE_REVIEW_STATUSES };

export function extractP209V12Drafts({ state, questions } = {}) {
  return extractP209V11Drafts({
    state,
    questions,
    examId: P209_V12_EXAM_ID,
    storageKey: P209_V12_STORAGE_KEY
  });
}

export function makePendingReviewTask(localTask) {
  return makePendingBase(localTask);
}
