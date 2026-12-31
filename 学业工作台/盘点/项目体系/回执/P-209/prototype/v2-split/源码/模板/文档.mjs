import { renderHeader } from './页头.mjs';
import { renderWorkbench } from './作战台.mjs';
import { renderDialog } from './弹层.mjs';

export function renderDocument(context) {
  return renderHeader(context) + renderWorkbench(context) + renderDialog(context);
}
