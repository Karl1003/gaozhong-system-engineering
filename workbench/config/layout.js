/* 守中致通 · 学业工作台 · 布局（自动生成，勿手改）
   源：config/layout.json + config/workbench.json
   生成：2026-12-17 20:36:05
*/
window.WORKBENCH_LAYOUT =
{
  "schema": "workbench/layout-v1",
  "version": "1.0.0",
  "note": "布局只记录顺序，不复制内容。内容仍以 config/workbench.json 为唯一源；本文件的 id 必须能在 workbench.json 里找到。",
  "slots": [
    {
      "id": "today.tasks",
      "label": "今日任务",
      "type": "task",
      "movable": true,
      "order": [
        "review",
        "recite",
        "calc",
        "gap"
      ]
    },
    {
      "id": "today.zones",
      "label": "职责区",
      "type": "zone",
      "movable": true,
      "order": [
        "knowledge",
        "toolbox",
        "build"
      ]
    }
  ],
  "rules": {
    "sameSlotOnly": true,
    "persistKey": "xy-layout-v1",
    "fallback": "workbench.json 原顺序；新增模块追加到末尾；已删除模块自动忽略。"
  }
};
