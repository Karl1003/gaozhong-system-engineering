import { renderShell } from './外壳.mjs';
import { renderFilters } from './筛选.mjs';
import { renderStorage } from './存储.mjs';
import { renderTodayLog } from './战报.mjs';
import { renderBackup } from './备份.mjs';
import { renderSessions } from './会话.mjs';
import { renderRuntime } from './运行时.mjs';
import { renderReview } from './回炉.mjs';
import { renderGaps } from './卡点.mjs';
import { renderTalk } from './讲弹层.mjs';
import { renderZoneEvents } from './分区事件.mjs';
import { renderLearningActions } from './学习操作.mjs';
import { renderBackupEvents } from './备份事件.mjs';
import { renderSelftest } from './自测.mjs';

export function renderClientScript(LEVEL_QUIZ) {
  return '\n' + renderShell() + renderFilters(LEVEL_QUIZ) + renderStorage() + renderTodayLog() + renderBackup() + renderSessions() + renderRuntime() + renderReview() + renderGaps() + renderTalk() + renderZoneEvents() + renderLearningActions() + renderBackupEvents() + renderSelftest();
}
