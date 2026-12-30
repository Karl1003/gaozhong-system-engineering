/* lab-icons.js — 实验器材图标（内联 SVG，离线可用，不引外部库）
   口径：32×32 线稿，stroke=currentColor，fill=none；只画能认出来的特征，不做写实。 */
window.WB_LAB_ICONS = (function () {
  const S = (inner) => `<svg viewBox="0 0 32 32" class="lab-ico" aria-hidden="true">${inner}</svg>`;
  return {
    /* 玻璃器皿 */
    tube: S('<path d="M12 5h8v17a4 4 0 0 1-8 0z"/><path d="M11 5h10"/><path d="M14 12h4M14 16h4M14 20h4"/>'),
    beaker: S('<path d="M9 7h13v17a3 3 0 0 1-3 3h-7a3 3 0 0 1-3-3z"/><path d="M8 7h15"/><path d="M12 12h3M12 16h3M12 20h3"/>'),
    cylinder: S('<path d="M12 4h8v19a3 3 0 0 1-3 3h-2a3 3 0 0 1-3-3z"/><path d="M9 27h14"/><path d="M14 9h4M14 13h4M14 17h4"/>'),
    flask: S('<path d="M14 5h4v7l6 12a2 2 0 0 1-2 3H10a2 2 0 0 1-2-3l6-12z"/><path d="M13 5h6"/><path d="M12 20h8"/>'),
    funnel: S('<path d="M8 6h16l-6 9v11h-4V15z"/><path d="M11 22h10"/>'),
    dropper: S('<circle cx="21" cy="9" r="4"/><path d="M18 12l-7 8-4 6 3-1 6-4 8-7"/>'),
    slide: S('<rect x="6" y="12" width="20" height="8" rx="1"/><path d="M13 12v8M19 12v8"/>'),
    /* 加热与夹持 */
    burner: S('<path d="M12 20h8v7h-8z"/><path d="M14 20v-3h4v3"/><path d="M16 13c3-2 1-5 0-6-2 2-4 4-3 6z"/><path d="M11 27h10"/>'),
    stand: S('<path d="M8 27h16"/><path d="M16 27V7"/><path d="M12 10h8"/><path d="M20 15h6v3h-6z"/>'),
    forceps: S('<path d="M8 6l8 10 4-4"/><path d="M8 26l8-10"/><circle cx="21" cy="11" r="2"/>'),
    /* 测量 */
    ruler: S('<rect x="4" y="12" width="24" height="8" rx="1"/><path d="M8 12v3M12 12v4M16 12v3M20 12v4M24 12v3"/>'),
    balance: S('<path d="M16 6v4"/><path d="M6 10h20"/><path d="M6 10l-3 6h6z"/><path d="M26 10l-3 6h6z"/><path d="M12 27h8"/><path d="M16 10v17"/>'),
    spring: S('<path d="M12 5h8"/><path d="M16 5v3"/><path d="M16 8l-4 3 8 3-8 3 8 3-8 3 4 3"/><path d="M12 26h8"/>'),
    thermo: S('<path d="M14 6a2 2 0 0 1 4 0v13a4 4 0 1 1-4 0z"/><path d="M16 10v11"/><path d="M19 9h3M19 13h3M19 17h3"/>'),
    ticker: S('<rect x="8" y="10" width="16" height="12" rx="2"/><circle cx="16" cy="16" r="2"/><path d="M4 12h4M4 20h4"/><path d="M24 16h5"/>'),
    /* 力学 */
    cart: S('<path d="M8 12h14v8H8z"/><circle cx="11" cy="23" r="2.5"/><circle cx="19" cy="23" r="2.5"/><path d="M8 16h14"/>'),
    block: S('<path d="M8 18l8-4 8 4-8 4z"/><path d="M8 18v5l8 4v-5"/><path d="M24 18v5l-8 4"/>'),
    board: S('<rect x="4" y="18" width="24" height="4" rx="1"/><path d="M8 22v5M24 22v5"/>'),
    weights: S('<path d="M11 12h10l3 14H8z"/><path d="M13 12a3 3 0 0 1 6 0"/>'),
    /* 电与光学 */
    laser: S('<rect x="6" y="13" width="12" height="6" rx="2"/><path d="M18 16h10"/><path d="M9 13v6"/>'),
    battery: S('<rect x="5" y="12" width="18" height="9" rx="1"/><path d="M23 15h3v3h-3"/><path d="M9 12v9M13 12v9"/><path d="M17 12v9"/>'),
    bulb: S('<circle cx="16" cy="13" r="6"/><path d="M13 19v3h6v-3"/><path d="M13 24h6"/><path d="M16 7v-2M10 10l-2-2M22 10l2-2"/>'),
    /* 显微 */
    microscope: S('<path d="M12 8h4l2 6h-4z"/><path d="M14 14l-4 8"/><path d="M7 22h14"/><path d="M9 22v4h10v-4"/><path d="M18 8l3-3"/><circle cx="10" cy="19" r="1.6"/>')
  };
})();
