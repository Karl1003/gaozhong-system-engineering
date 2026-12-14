// 自绘近似件：24×24 坐标空间，描边由 build 统一注入。
// 仅用基础图元：path/circle/rect/line/polyline/polygon/ellipse。

const shapes = {
  stand: () => `
    <line x1="3" y1="21" x2="21" y2="21"/>
    <line x1="6" y1="4" x2="6" y2="21"/>
    <line x1="6" y1="8" x2="13" y2="8"/>
    <line x1="6" y1="14" x2="12" y2="14"/>
    <circle cx="13" cy="8" r="1.2"/>`,
  spring: () => `
    <line x1="5" y1="3" x2="9" y2="3"/>
    <line x1="5" y1="21" x2="9" y2="21"/>
    <path d="M5 3 L11 7 L5 11 L11 15 L5 19"/>`,
  track: () => `
    <rect x="2" y="10" width="20" height="8" rx="1"/>
    <line x1="2" y1="14" x2="22" y2="14"/>
    <line x1="6" y1="18" x2="6" y2="21"/>
    <line x1="18" y1="18" x2="18" y2="21"/>`,
  '酒精灯': () => `
    <path d="M7 11 h10 l1.2 7.5 a2 2 0 0 1-2 2.2 H7.8 a2 2 0 0 1-2-2.2 Z"/>
    <rect x="10" y="6" width="4" height="5"/>
    <path d="M12 3.2 c1.4 1.4 1.4 2.8 0 4 -1.4-1.2-1.4-2.6 0-4 z" fill="#0e7c9b"/>`,
  '三脚架': () => `
    <rect x="4" y="6" width="16" height="2" rx="1"/>
    <line x1="7" y1="8" x2="4" y2="21"/>
    <line x1="12" y1="8" x2="12" y2="21"/>
    <line x1="17" y1="8" x2="20" y2="21"/>`,
  '陶土网': () => `
    <rect x="5" y="5" width="14" height="14" rx="1"/>
    <line x1="5" y1="10" x2="19" y2="10"/>
    <line x1="5" y1="15" x2="19" y2="15"/>
    <line x1="10" y1="5" x2="10" y2="19"/>
    <line x1="15" y1="5" x2="15" y2="19"/>`,
  '石墨电极': () => `
    <rect x="10" y="3" width="4" height="18" rx="1.5"/>
    <line x1="12" y1="3" x2="12" y2="1"/>`,
  '导线': () => `
    <polyline points="3,12 8,12 8,6 15,6 15,12 21,12"/>`,
  '药匙': () => `
    <line x1="4" y1="19" x2="12" y2="11"/>
    <circle cx="15" cy="7.5" r="2.6"/>`,
  '镊子': () => `
    <line x1="6" y1="3" x2="11" y2="12"/>
    <line x1="18" y1="3" x2="13" y2="12"/>
    <line x1="11" y1="12" x2="9" y2="21"/>
    <line x1="13" y1="12" x2="15" y2="21"/>`,
  '滤纸': () => `
    <rect x="5" y="5" width="14" height="14" rx="1"/>
    <line x1="8" y1="9" x2="16" y2="9"/>
    <line x1="8" y1="13" x2="16" y2="13"/>`,
  '玻璃片': () => `
    <rect x="4" y="10" width="16" height="4" rx="1"/>`,
  '坩埚': () => `
    <path d="M6 9 h12 l-1.6 8 a2 2 0 0 1-2 1.8 H9.6 a2 2 0 0 1-2-1.8 Z"/>
    <line x1="5" y1="9" x2="19" y2="9"/>`,
  '泥三角': () => `
    <path d="M12 5 L5 18 H19 Z"/>
    <line x1="8" y1="18" x2="6" y2="21"/>
    <line x1="16" y1="18" x2="18" y2="21"/>`,
  '坩埚钳': () => `
    <line x1="5" y1="3" x2="13" y2="12"/>
    <line x1="19" y1="3" x2="11" y2="12"/>
    <circle cx="12" cy="12" r="1.3"/>
    <line x1="13" y1="12" x2="11" y2="21"/>
    <line x1="11" y1="12" x2="13" y2="21"/>`,
  'pH试纸': () => `
    <rect x="3" y="9" width="18" height="6" rx="1"/>
    <rect x="5" y="10.5" width="4" height="3" fill="#0e7c9b" stroke="none"/>
    <rect x="10" y="10.5" width="4" height="3" fill="#b4543a" stroke="none"/>
    <rect x="15" y="10.5" width="4" height="3" fill="#1f3b4d" stroke="none"/>`,
  '试管夹': () => `
    <rect x="8" y="4" width="8" height="4" rx="1"/>
    <line x1="12" y1="8" x2="12" y2="20"/>
    <line x1="8" y1="8" x2="6" y2="20"/>`,
  '铁架台': () => shapes.stand(),
  '导管': () => `
    <polyline points="3,6 12,6 12,18 21,18"/>`,
  '铂丝': () => `
    <circle cx="12" cy="8" r="3"/>
    <line x1="12" y1="11" x2="12" y2="21"/>`,
  '蓝色钴玻璃': () => `
    <rect x="6" y="6" width="12" height="12" rx="2" fill="#0e7c9b" fill-opacity="0.18" stroke="#0e7c9b"/>`,
  '集气瓶': () => `
    <rect x="7" y="6" width="10" height="15" rx="2"/>
    <line x1="9" y1="3" x2="15" y2="3"/>
    <line x1="9" y1="3" x2="9" y2="6"/>
    <line x1="15" y1="3" x2="15" y2="6"/>`,
  '量筒': () => `
    <rect x="8" y="3" width="8" height="18"/>
    <line x1="5" y1="21" x2="19" y2="21"/>
    <line x1="8" y1="7" x2="11" y2="7"/>
    <line x1="8" y1="11" x2="11" y2="11"/>
    <line x1="8" y1="15" x2="11" y2="15"/>`,
  '玻璃棒': () => `
    <rect x="10" y="2" width="4" height="20" rx="2"/>`,
  '容量瓶': () => `
    <rect x="10" y="3" width="4" height="10"/>
    <circle cx="12" cy="16" r="5"/>
    <line x1="9" y1="3" x2="15" y2="3"/>`,
  '砂纸': () => `
    <rect x="5" y="6" width="14" height="12" rx="1"/>
    <line x1="8" y1="10" x2="10" y2="12"/>
    <line x1="13" y1="12" x2="15" y2="10"/>
    <line x1="9" y1="15" x2="11" y2="16"/>
    <line x1="14" y1="15" x2="16" y2="16"/>`,
  '水槽': () => `
    <path d="M3 9 h18 l-1.2 9 H4.2 Z"/>
    <line x1="5" y1="13" x2="19" y2="13"/>`,
  '点滴板': () => `
    <rect x="4" y="8" width="16" height="9" rx="1"/>
    <circle cx="8" cy="12.5" r="1.6"/>
    <circle cx="12" cy="12.5" r="1.6"/>
    <circle cx="16" cy="12.5" r="1.6"/>`,
  '试管架': () => `
    <line x1="4" y1="8" x2="20" y2="8"/>
    <line x1="4" y1="17" x2="20" y2="17"/>
    <line x1="6" y1="8" x2="6" y2="17"/>
    <line x1="18" y1="8" x2="18" y2="17"/>
    <line x1="10" y1="8" x2="10" y2="17"/>
    <line x1="14" y1="8" x2="14" y2="17"/>`,
};

export default shapes;
