/* 生成物：由 scripts/build-architecture.mjs 从 contracts/panel-slots.json 生成，不手改。 */
window.WB_PANEL_SLOTS = {
  "schema": "workbench/panel-slots/v1",
  "version": "1.0.0",
  "owner": "main线（单写者）",
  "updated": "2026-12-26",
  "note": "可编排面板组唯一清单；由 scripts/build-architecture.mjs 生成 data/panel-slots.js，dash-layout.js 只读运行产物，不再在代码里手写 AUTO_GROUPS。",
  "groups": [
    {
      "key": "progress.hero",
      "owner": "view.progress",
      "sel": ".pg-hero",
      "item": ".pg-metric"
    },
    {
      "key": "progress.grid",
      "owner": "view.progress",
      "sel": ".pg-grid",
      "item": ".pg-panel"
    },
    {
      "key": "progress.subjects",
      "owner": "view.progress",
      "sel": ".pg-subs",
      "item": ".pg-sub"
    },
    {
      "key": "status.kpis",
      "owner": "view.status",
      "sel": ".status-kpis",
      "item": ".status-kpi"
    },
    {
      "key": "status.side",
      "owner": "view.status",
      "sel": ".status-side",
      "item": ".card"
    },
    {
      "key": "knowledge.main",
      "owner": "view.knowledge",
      "sel": ".knx-main",
      "item": "section.knx-card"
    },
    {
      "key": "knowledge.duo",
      "owner": "view.knowledge",
      "sel": ".knx-duo",
      "item": ".knx-card"
    },
    {
      "key": "knowledge.side",
      "owner": "view.knowledge",
      "sel": ".knx-side",
      "item": "section.knx-side-card"
    },
    {
      "key": "practice.side",
      "owner": "view.practice",
      "sel": ".pr-side",
      "item": ".pr-side-card"
    },
    {
      "key": "topic.cols",
      "owner": "view.topic",
      "sel": ".tp-cols",
      "item": ".tp-col"
    },
    {
      "key": "subject.chapters",
      "owner": "view.subject",
      "sel": ".subject-dir-chaps",
      "item": ".sd-ch"
    },
    {
      "key": "build.faces",
      "owner": "view.build",
      "sel": ".build-page .grid.g2",
      "item": ".face-card"
    },
    {
      "key": "build.bridges",
      "owner": "view.build",
      "sel": ".build-tri-grid",
      "item": ".build-tri-card"
    },
    {
      "key": "build.human",
      "owner": "view.build",
      "sel": ".build-human-grid",
      "item": ".build-human-item"
    },
    {
      "key": "build.boards",
      "owner": "view.build",
      "sel": ".build-page .grid.g4",
      "item": ".card"
    },
    {
      "key": "board.panels",
      "owner": "view.board",
      "sel": ".bd-panels",
      "item": ".bd-panel"
    }
  ]
};
