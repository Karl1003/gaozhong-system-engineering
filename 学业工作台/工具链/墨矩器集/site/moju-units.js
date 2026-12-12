/* 墨矩器集 · 单位换算全量表（基础量 → 国际单位制基准量） */
(function () {
  window.MOJU_UNITS_FULL = {
    length: {
      label: '长度',
      units: [
        { key: 'nm', name: '纳米 nm', factor: 1e-9 },
        { key: 'um', name: '微米 μm', factor: 1e-6 },
        { key: 'mm', name: '毫米 mm', factor: 1e-3 },
        { key: 'cm', name: '厘米 cm', factor: 1e-2 },
        { key: 'dm', name: '分米 dm', factor: 0.1 },
        { key: 'm', name: '米 m', factor: 1 },
        { key: 'dam', name: '十米 dam', factor: 10 },
        { key: 'hm', name: '百米 hm', factor: 100 },
        { key: 'km', name: '千米 km', factor: 1000 },
        { key: 'in', name: '英寸 in', factor: 0.0254 },
        { key: 'ft', name: '英尺 ft', factor: 0.3048 },
        { key: 'yd', name: '码 yd', factor: 0.9144 },
        { key: 'mi', name: '英里 mi', factor: 1609.344 },
        { key: 'nmi', name: '海里 nmi', factor: 1852 },
        { key: 'li', name: '里', factor: 500 },
        { key: 'zhang', name: '丈', factor: 10 / 3 },
        { key: 'chi', name: '尺', factor: 1 / 3 },
        { key: 'cun', name: '寸', factor: 1 / 30 }
      ],
      defaults: ['m', 'cm']
    },
    area: {
      label: '面积',
      units: [
        { key: 'mm2', name: '平方毫米 mm²', factor: 1e-6 },
        { key: 'cm2', name: '平方厘米 cm²', factor: 1e-4 },
        { key: 'dm2', name: '平方分米 dm²', factor: 0.01 },
        { key: 'm2', name: '平方米 m²', factor: 1 },
        { key: 'dam2', name: '公亩 dam²', factor: 100 },
        { key: 'hm2', name: '公顷 hm²', factor: 10000 },
        { key: 'km2', name: '平方千米 km²', factor: 1e6 },
        { key: 'mu', name: '亩', factor: 2000 / 3 },
        { key: 'in2', name: '平方英寸 in²', factor: 0.00064516 },
        { key: 'ft2', name: '平方英尺 ft²', factor: 0.09290304 },
        { key: 'yd2', name: '平方码 yd²', factor: 0.83612736 },
        { key: 'acre', name: '英亩 acre', factor: 4046.8564224 },
        { key: 'mi2', name: '平方英里 mi²', factor: 2589988.110336 }
      ],
      defaults: ['m2', 'cm2']
    },
    volume: {
      label: '体积',
      units: [
        { key: 'mm3', name: '立方毫米 mm³', factor: 1e-6 },
        { key: 'cm3', name: '立方厘米 cm³', factor: 1e-3 },
        { key: 'ml', name: '毫升 mL', factor: 1e-3 },
        { key: 'cl', name: '厘升 cL', factor: 0.01 },
        { key: 'dl', name: '分升 dL', factor: 0.1 },
        { key: 'l', name: '升 L', factor: 1 },
        { key: 'm3', name: '立方米 m³', factor: 1000 },
        { key: 'dam3', name: '立方十米 dam³', factor: 1e6 },
        { key: 'km3', name: '立方千米 km³', factor: 1e12 },
        { key: 'tsp', name: '茶匙(美) tsp', factor: 0.00492892159375 },
        { key: 'tbsp', name: '汤匙(美) tbsp', factor: 0.01478676478125 },
        { key: 'floz', name: '液量盎司(美) fl oz', factor: 0.0295735295625 },
        { key: 'cup', name: '杯(美) cup', factor: 0.2365882365 },
        { key: 'pt', name: '品脱(美) pt', factor: 0.473176473 },
        { key: 'qt', name: '夸脱(美) qt', factor: 0.946352946 },
        { key: 'galus', name: '加仑(美) gal', factor: 3.785411784 },
        { key: 'galuk', name: '加仑(英) gal', factor: 4.54609 },
        { key: 'bbl', name: '桶(石油) bbl', factor: 158.987294928 }
      ],
      defaults: ['l', 'ml']
    },
    mass: {
      label: '质量',
      units: [
        { key: 'ug', name: '微克 μg', factor: 1e-9 },
        { key: 'mg', name: '毫克 mg', factor: 1e-6 },
        { key: 'g', name: '克 g', factor: 1e-3 },
        { key: 'dag', name: '十克 dag', factor: 0.01 },
        { key: 'hg', name: '百克 hg', factor: 0.1 },
        { key: 'kg', name: '千克 kg', factor: 1 },
        { key: 't', name: '吨 t', factor: 1000 },
        { key: 'kt', name: '千吨 kt', factor: 1e6 },
        { key: 'lb', name: '磅 lb', factor: 0.45359237 },
        { key: 'oz', name: '盎司 oz', factor: 0.028349523125 },
        { key: 'st', name: '英石 st', factor: 6.35029318 },
        { key: 'ton_us', name: '短吨(美) ton', factor: 907.18474 },
        { key: 'ton_uk', name: '长吨(英) ton', factor: 1016.0469088 },
        { key: 'jin', name: '斤', factor: 0.5 },
        { key: 'liang', name: '两', factor: 0.05 },
        { key: 'qian', name: '钱', factor: 0.005 },
        { key: 'dan', name: '担', factor: 50 }
      ],
      defaults: ['kg', 'g']
    },
    temperature: {
      label: '温度',
      units: [
        { key: 'c', name: '摄氏度 ℃' },
        { key: 'f', name: '华氏度 ℉' },
        { key: 'k', name: '开尔文 K' },
        { key: 'r', name: '兰氏度 °R' }
      ],
      defaults: ['c', 'f']
    },
    speed: {
      label: '速度',
      units: [
        { key: 'mms', name: '毫米/秒 mm/s', factor: 1e-3 },
        { key: 'cms', name: '厘米/秒 cm/s', factor: 0.01 },
        { key: 'mmin', name: '米/分 m/min', factor: 1 / 60 },
        { key: 'ms', name: '米/秒 m/s', factor: 1 },
        { key: 'kmmin', name: '千米/分 km/min', factor: 1000 / 60 },
        { key: 'kmh', name: '千米/时 km/h', factor: 1 / 3.6 },
        { key: 'mph', name: '英里/时 mph', factor: 0.44704 },
        { key: 'fts', name: '英尺/秒 ft/s', factor: 0.3048 },
        { key: 'knot', name: '节 kn', factor: 1852 / 3600 },
        { key: 'mach', name: '马赫 Ma（15℃空气）', factor: 340.3 }
      ],
      defaults: ['kmh', 'ms']
    },
    acceleration: {
      label: '加速度',
      units: [
        { key: 'mms2', name: '毫米/秒² mm/s²', factor: 1e-3 },
        { key: 'cms2', name: '厘米/秒² cm/s²', factor: 0.01 },
        { key: 'ms2', name: '米/秒² m/s²', factor: 1 },
        { key: 'gal', name: '伽 Gal', factor: 0.01 },
        { key: 'g0', name: '重力加速度 g', factor: 9.80665 },
        { key: 'fts2', name: '英尺/秒² ft/s²', factor: 0.3048 }
      ],
      defaults: ['ms2', 'g0']
    },
    time: {
      label: '时间',
      units: [
        { key: 'ns', name: '纳秒 ns', factor: 1e-9 },
        { key: 'us', name: '微秒 μs', factor: 1e-6 },
        { key: 'ms', name: '毫秒 ms', factor: 1e-3 },
        { key: 's', name: '秒 s', factor: 1 },
        { key: 'min', name: '分钟 min', factor: 60 },
        { key: 'h', name: '小时 h', factor: 3600 },
        { key: 'day', name: '天 d', factor: 86400 },
        { key: 'week', name: '周', factor: 604800 },
        { key: 'fortnight', name: '双周', factor: 1209600 },
        { key: 'month', name: '月（30 天）', factor: 2592000 },
        { key: 'year', name: '年（365 天）', factor: 31536000 },
        { key: 'decade', name: '十年', factor: 315360000 },
        { key: 'century', name: '世纪', factor: 3153600000 }
      ],
      defaults: ['h', 'min']
    },
    pressure: {
      label: '压强',
      units: [
        { key: 'pa', name: '帕 Pa', factor: 1 },
        { key: 'hpa', name: '百帕 hPa', factor: 100 },
        { key: 'kpa', name: '千帕 kPa', factor: 1e3 },
        { key: 'mpa', name: '兆帕 MPa', factor: 1e6 },
        { key: 'gpa', name: '吉帕 GPa', factor: 1e9 },
        { key: 'bar', name: '巴 bar', factor: 1e5 },
        { key: 'mbar', name: '毫巴 mbar', factor: 100 },
        { key: 'atm', name: '标准大气压 atm', factor: 101325 },
        { key: 'at', name: '工程大气压 at', factor: 98066.5 },
        { key: 'torr', name: '托 Torr', factor: 101325 / 760 },
        { key: 'mmhg', name: '毫米汞柱 mmHg', factor: 133.322387415 },
        { key: 'cmh2o', name: '厘米水柱 cmH₂O', factor: 98.0665 },
        { key: 'psi', name: '磅/平方英寸 psi', factor: 6894.757293168 },
        { key: 'ksi', name: '千磅/平方英寸 ksi', factor: 6894757.293168 },
        { key: 'kgfcm2', name: '千克力/平方厘米 kgf/cm²', factor: 98066.5 }
      ],
      defaults: ['atm', 'kpa']
    },
    force: {
      label: '力',
      units: [
        { key: 'mn', name: '毫牛 mN', factor: 1e-3 },
        { key: 'n', name: '牛顿 N', factor: 1 },
        { key: 'kn', name: '千牛 kN', factor: 1000 },
        { key: 'dyn', name: '达因 dyn', factor: 1e-5 },
        { key: 'gf', name: '克力 gf', factor: 9.80665e-3 },
        { key: 'kgf', name: '千克力 kgf', factor: 9.80665 },
        { key: 'lbf', name: '磅力 lbf', factor: 4.4482216152605 },
        { key: 'kip', name: '千磅力 kip', factor: 4448.2216152605 },
        { key: 'tonf', name: '吨力 tonf', factor: 9806.65 }
      ],
      defaults: ['n', 'kgf']
    },
    energy: {
      label: '能量',
      units: [
        { key: 'j', name: '焦 J', factor: 1 },
        { key: 'kj', name: '千焦 kJ', factor: 1e3 },
        { key: 'mj', name: '兆焦 MJ', factor: 1e6 },
        { key: 'gj', name: '吉焦 GJ', factor: 1e9 },
        { key: 'cal', name: '卡 cal', factor: 4.184 },
        { key: 'kcal', name: '千卡 kcal', factor: 4184 },
        { key: 'wh', name: '瓦时 Wh', factor: 3600 },
        { key: 'kwh', name: '千瓦时 kWh', factor: 3.6e6 },
        { key: 'mwh', name: '兆瓦时 MWh', factor: 3.6e9 },
        { key: 'ev', name: '电子伏 eV', factor: 1.602176634e-19 },
        { key: 'kev', name: '千电子伏 keV', factor: 1.602176634e-16 },
        { key: 'mev', name: '兆电子伏 MeV', factor: 1.602176634e-13 },
        { key: 'gev', name: '吉电子伏 GeV', factor: 1.602176634e-10 },
        { key: 'btu', name: '英热单位 BTU', factor: 1055.05585262 },
        { key: 'ftlb', name: '英尺·磅 ft·lb', factor: 1.3558179483314 },
        { key: 'erg', name: '尔格 erg', factor: 1e-7 },
        { key: 'therm', name: '撒姆 therm', factor: 105505585.262 },
        { key: 'tce', name: '吨标准煤 tce', factor: 29.3076e9 },
        { key: 'tnt', name: '吨 TNT', factor: 4.184e9 }
      ],
      defaults: ['j', 'cal']
    },
    power: {
      label: '功率',
      units: [
        { key: 'uw', name: '微瓦 μW', factor: 1e-6 },
        { key: 'mw', name: '毫瓦 mW', factor: 1e-3 },
        { key: 'w', name: '瓦 W', factor: 1 },
        { key: 'kw', name: '千瓦 kW', factor: 1e3 },
        { key: 'megaw', name: '兆瓦 MW', factor: 1e6 },
        { key: 'gw', name: '吉瓦 GW', factor: 1e9 },
        { key: 'hp', name: '马力(英) hp', factor: 745.6998715823 },
        { key: 'ps', name: '马力(米制) PS', factor: 735.49875 },
        { key: 'btuh', name: 'BTU/时 BTU/h', factor: 0.2930710701722 },
        { key: 'kcalh', name: '千卡/时 kcal/h', factor: 1.163 },
        { key: 'ftlbs', name: '英尺·磅/秒 ft·lb/s', factor: 1.3558179483314 }
      ],
      defaults: ['w', 'kw']
    },
    charge: {
      label: '电荷',
      units: [
        { key: 'nc', name: '纳库 nC', factor: 1e-9 },
        { key: 'uc', name: '微库 μC', factor: 1e-6 },
        { key: 'mc', name: '毫库 mC', factor: 1e-3 },
        { key: 'c', name: '库仑 C', factor: 1 },
        { key: 'ah', name: '安时 Ah', factor: 3600 },
        { key: 'mah', name: '毫安时 mAh', factor: 3.6 },
        { key: 'faraday', name: '法拉第 F（1 mol 电子）', factor: 96485.33212 }
      ],
      defaults: ['c', 'ah']
    },
    current: {
      label: '电流',
      units: [
        { key: 'na', name: '纳安 nA', factor: 1e-9 },
        { key: 'ua', name: '微安 μA', factor: 1e-6 },
        { key: 'ma', name: '毫安 mA', factor: 1e-3 },
        { key: 'a', name: '安培 A', factor: 1 },
        { key: 'ka', name: '千安 kA', factor: 1e3 }
      ],
      defaults: ['a', 'ma']
    },
    voltage: {
      label: '电压',
      units: [
        { key: 'uv', name: '微伏 μV', factor: 1e-6 },
        { key: 'mv', name: '毫伏 mV', factor: 1e-3 },
        { key: 'v', name: '伏特 V', factor: 1 },
        { key: 'kv', name: '千伏 kV', factor: 1e3 },
        { key: 'megav', name: '兆伏 MV', factor: 1e6 }
      ],
      defaults: ['v', 'mv']
    },
    resistance: {
      label: '电阻',
      units: [
        { key: 'mohm', name: '毫欧 mΩ', factor: 1e-3 },
        { key: 'ohm', name: '欧姆 Ω', factor: 1 },
        { key: 'kohm', name: '千欧 kΩ', factor: 1e3 },
        { key: 'megohm', name: '兆欧 MΩ', factor: 1e6 },
        { key: 'gohm', name: '吉欧 GΩ', factor: 1e9 }
      ],
      defaults: ['ohm', 'kohm']
    },
    conductance: {
      label: '电导',
      units: [
        { key: 'ns', name: '纳西 nS', factor: 1e-9 },
        { key: 'us', name: '微西 μS', factor: 1e-6 },
        { key: 'ms', name: '毫西 mS', factor: 1e-3 },
        { key: 's', name: '西门子 S', factor: 1 }
      ],
      defaults: ['s', 'ms']
    },
    capacitance: {
      label: '电容',
      units: [
        { key: 'pf', name: '皮发 pF', factor: 1e-12 },
        { key: 'nf', name: '纳发 nF', factor: 1e-9 },
        { key: 'uf', name: '微发 μF', factor: 1e-6 },
        { key: 'mf', name: '毫发 mF', factor: 1e-3 },
        { key: 'f', name: '法拉 F', factor: 1 }
      ],
      defaults: ['uf', 'nf']
    },
    inductance: {
      label: '电感',
      units: [
        { key: 'nh', name: '纳亨 nH', factor: 1e-9 },
        { key: 'uh', name: '微亨 μH', factor: 1e-6 },
        { key: 'mh', name: '毫亨 mH', factor: 1e-3 },
        { key: 'h', name: '亨利 H', factor: 1 }
      ],
      defaults: ['mh', 'uh']
    },
    magneticFlux: {
      label: '磁通量',
      units: [
        { key: 'wb', name: '韦伯 Wb', factor: 1 },
        { key: 'mwb', name: '毫韦 mWb', factor: 1e-3 },
        { key: 'uwb', name: '微韦 μWb', factor: 1e-6 },
        { key: 'mx', name: '麦克斯韦 Mx', factor: 1e-8 }
      ],
      defaults: ['wb', 'mwb']
    },
    magneticFluxDensity: {
      label: '磁感应强度',
      units: [
        { key: 'nt', name: '纳特斯拉 nT', factor: 1e-9 },
        { key: 'ut', name: '微特斯拉 μT', factor: 1e-6 },
        { key: 'mt', name: '毫特斯拉 mT', factor: 1e-3 },
        { key: 't', name: '特斯拉 T', factor: 1 },
        { key: 'gs', name: '高斯 Gs', factor: 1e-4 }
      ],
      defaults: ['t', 'mt']
    },
    frequency: {
      label: '频率',
      units: [
        { key: 'hz', name: '赫兹 Hz', factor: 1 },
        { key: 'khz', name: '千赫 kHz', factor: 1e3 },
        { key: 'mhz', name: '兆赫 MHz', factor: 1e6 },
        { key: 'ghz', name: '吉赫 GHz', factor: 1e9 },
        { key: 'thz', name: '太赫 THz', factor: 1e12 },
        { key: 'rpm', name: '转/分 rpm', factor: 1 / 60 }
      ],
      defaults: ['hz', 'khz']
    },
    angularVelocity: {
      label: '角速度',
      units: [
        { key: 'rads', name: '弧度/秒 rad/s', factor: 1 },
        { key: 'degs', name: '度/秒 °/s', factor: Math.PI / 180 },
        { key: 'rpm', name: '转/分 rpm', factor: Math.PI / 30 }
      ],
      defaults: ['rads', 'rpm']
    },
    angle: {
      label: '角度',
      units: [
        { key: 'rad', name: '弧度 rad', factor: 1 },
        { key: 'deg', name: '度 °', factor: Math.PI / 180 },
        { key: 'grad', name: '百分度 grad', factor: Math.PI / 200 },
        { key: 'turn', name: '圈 turn', factor: Math.PI * 2 },
        { key: 'arcmin', name: '角分 ′', factor: Math.PI / 10800 },
        { key: 'arcsec', name: '角秒 ″', factor: Math.PI / 648000 }
      ],
      defaults: ['deg', 'rad']
    },
    solidAngle: {
      label: '立体角',
      units: [
        { key: 'sr', name: '球面度 sr', factor: 1 },
        { key: 'msr', name: '毫球面度 msr', factor: 1e-3 },
        { key: 'usr', name: '微球面度 μsr', factor: 1e-6 }
      ],
      defaults: ['sr', 'msr']
    },
    data: {
      label: '数据量',
      units: [
        { key: 'bit', name: '比特 bit', factor: 0.125 },
        { key: 'b', name: '字节 B', factor: 1 },
        { key: 'kb', name: '千字节 kB（1000）', factor: 1e3 },
        { key: 'mb', name: '兆字节 MB（10⁶）', factor: 1e6 },
        { key: 'gb', name: '吉字节 GB（10⁹）', factor: 1e9 },
        { key: 'tb', name: '太字节 TB（10¹²）', factor: 1e12 },
        { key: 'pb', name: '拍字节 PB（10¹⁵）', factor: 1e15 },
        { key: 'kib', name: 'KiB（1024）', factor: 1024 },
        { key: 'mib', name: 'MiB（1024²）', factor: 1048576 },
        { key: 'gib', name: 'GiB（1024³）', factor: 1073741824 },
        { key: 'tib', name: 'TiB（1024⁴）', factor: 1099511627776 }
      ],
      defaults: ['mb', 'gb']
    },
    dataRate: {
      label: '数据传输速率',
      units: [
        { key: 'bps', name: '比特/秒 bps', factor: 1 },
        { key: 'kbps', name: '千比特/秒 kbps', factor: 1e3 },
        { key: 'mbps', name: '兆比特/秒 Mbps', factor: 1e6 },
        { key: 'gbps', name: '吉比特/秒 Gbps', factor: 1e9 },
        { key: 'Bps', name: '字节/秒 B/s', factor: 8 },
        { key: 'KBps', name: '千字节/秒 kB/s', factor: 8e3 },
        { key: 'MBps', name: '兆字节/秒 MB/s', factor: 8e6 }
      ],
      defaults: ['mbps', 'MBps']
    },
    amount: {
      label: '物质的量',
      units: [
        { key: 'nmol', name: '纳摩尔 nmol', factor: 1e-9 },
        { key: 'umol', name: '微摩尔 μmol', factor: 1e-6 },
        { key: 'mmol', name: '毫摩尔 mmol', factor: 1e-3 },
        { key: 'mol', name: '摩尔 mol', factor: 1 },
        { key: 'kmol', name: '千摩尔 kmol', factor: 1e3 }
      ],
      defaults: ['mol', 'mmol']
    },
    concentration: {
      label: '物质的量浓度',
      units: [
        { key: 'umoll', name: '微摩尔/升 μmol/L', factor: 1e-6 },
        { key: 'mmoll', name: '毫摩尔/升 mmol/L', factor: 1e-3 },
        { key: 'moll', name: '摩尔/升 mol/L', factor: 1 },
        { key: 'molm3', name: '摩尔/立方米 mol/m³', factor: 1e-3 },
        { key: 'molml', name: '摩尔/毫升 mol/mL', factor: 1000 }
      ],
      defaults: ['moll', 'mmoll']
    },
    molality: {
      label: '质量摩尔浓度',
      units: [
        { key: 'mmolkg', name: '毫摩尔/千克 mmol/kg', factor: 1e-3 },
        { key: 'molkg', name: '摩尔/千克 mol/kg', factor: 1 }
      ],
      defaults: ['molkg', 'mmolkg']
    },
    molarMass: {
      label: '摩尔质量',
      units: [
        { key: 'mgmol', name: '毫克/摩尔 mg/mol', factor: 1e-3 },
        { key: 'gmol', name: '克/摩尔 g/mol', factor: 1 },
        { key: 'kgmol', name: '千克/摩尔 kg/mol', factor: 1e3 },
        { key: 'kgkmol', name: '千克/千摩尔 kg/kmol', factor: 1 }
      ],
      defaults: ['gmol', 'kgmol']
    },
    density: {
      label: '密度',
      units: [
        { key: 'gcm3', name: '克/立方厘米 g/cm³', factor: 1000 },
        { key: 'gml', name: '克/毫升 g/mL', factor: 1000 },
        { key: 'gl', name: '克/升 g/L', factor: 1 },
        { key: 'kgm3', name: '千克/立方米 kg/m³', factor: 1 },
        { key: 'kgl', name: '千克/升 kg/L', factor: 1000 },
        { key: 'tm3', name: '吨/立方米 t/m³', factor: 1000 },
        { key: 'lbft3', name: '磅/立方英尺 lb/ft³', factor: 16.01846337396 },
        { key: 'lbin3', name: '磅/立方英寸 lb/in³', factor: 27679.90471019 },
        { key: 'ozgal', name: '盎司/加仑(美) oz/gal', factor: 7.489151707 }
      ],
      defaults: ['gcm3', 'kgl']
    },
    viscosityDynamic: {
      label: '动力粘度',
      units: [
        { key: 'pas', name: '帕·秒 Pa·s', factor: 1 },
        { key: 'mpas', name: '毫帕·秒 mPa·s', factor: 1e-3 },
        { key: 'p', name: '泊 P', factor: 0.1 },
        { key: 'cp', name: '厘泊 cP', factor: 1e-3 }
      ],
      defaults: ['mpas', 'cp']
    },
    viscosityKinematic: {
      label: '运动粘度',
      units: [
        { key: 'm2s', name: '平方米/秒 m²/s', factor: 1 },
        { key: 'cm2s', name: '斯托克斯 St', factor: 1e-4 },
        { key: 'mm2s', name: '厘斯托克斯 cSt', factor: 1e-6 }
      ],
      defaults: ['mm2s', 'cm2s']
    },
    flowVolume: {
      label: '体积流量',
      units: [
        { key: 'mls', name: '毫升/秒 mL/s', factor: 1e-6 },
        { key: 'ls', name: '升/秒 L/s', factor: 1e-3 },
        { key: 'lmin', name: '升/分 L/min', factor: 1e-3 / 60 },
        { key: 'lh', name: '升/时 L/h', factor: 1e-3 / 3600 },
        { key: 'm3s', name: '立方米/秒 m³/s', factor: 1 },
        { key: 'm3h', name: '立方米/时 m³/h', factor: 1 / 3600 },
        { key: 'gpm', name: '加仑/分(美) gpm', factor: 3.785411784e-3 / 60 }
      ],
      defaults: ['lh', 'lmin']
    },
    flowMass: {
      label: '质量流量',
      units: [
        { key: 'gs', name: '克/秒 g/s', factor: 1e-3 },
        { key: 'kgs', name: '千克/秒 kg/s', factor: 1 },
        { key: 'kgh', name: '千克/时 kg/h', factor: 1 / 3600 },
        { key: 'th', name: '吨/时 t/h', factor: 1000 / 3600 },
        { key: 'lbs', name: '磅/秒 lb/s', factor: 0.45359237 }
      ],
      defaults: ['kgh', 'th']
    },
    illuminance: {
      label: '照度',
      units: [
        { key: 'lx', name: '勒克斯 lx', factor: 1 },
        { key: 'klx', name: '千勒克斯 klx', factor: 1e3 },
        { key: 'fc', name: '英尺烛光 fc', factor: 10.76391041671 },
        { key: 'phot', name: '辐透 phot', factor: 10000 }
      ],
      defaults: ['lx', 'klx']
    },
    luminance: {
      label: '亮度',
      units: [
        { key: 'nit', name: '尼特 cd/m²', factor: 1 },
        { key: 'stilb', name: '熙提 cd/cm²', factor: 10000 }
      ],
      defaults: ['nit', 'stilb']
    },
    luminousFlux: {
      label: '光通量',
      units: [
        { key: 'lm', name: '流明 lm', factor: 1 },
        { key: 'klm', name: '千流明 klm', factor: 1e3 }
      ],
      defaults: ['lm', 'klm']
    },
    radioactivity: {
      label: '放射性活度',
      units: [
        { key: 'bq', name: '贝可 Bq', factor: 1 },
        { key: 'kbq', name: '千贝可 kBq', factor: 1e3 },
        { key: 'mbq', name: '兆贝可 MBq', factor: 1e6 },
        { key: 'gbq', name: '吉贝可 GBq', factor: 1e9 },
        { key: 'tbq', name: '太贝可 TBq', factor: 1e12 },
        { key: 'ci', name: '居里 Ci', factor: 3.7e10 },
        { key: 'mci', name: '毫居里 mCi', factor: 3.7e7 },
        { key: 'uci', name: '微居里 μCi', factor: 3.7e4 }
      ],
      defaults: ['bq', 'kbq']
    },
    absorbedDose: {
      label: '吸收剂量',
      units: [
        { key: 'gy', name: '戈瑞 Gy', factor: 1 },
        { key: 'mgy', name: '毫戈瑞 mGy', factor: 1e-3 },
        { key: 'kgy', name: '千戈瑞 kGy', factor: 1e3 },
        { key: 'rad', name: '拉德 rad', factor: 0.01 },
        { key: 'mrad', name: '毫拉德 mrad', factor: 1e-5 }
      ],
      defaults: ['gy', 'mgy']
    },
    doseEquivalent: {
      label: '当量剂量',
      units: [
        { key: 'sv', name: '希沃特 Sv', factor: 1 },
        { key: 'msv', name: '毫希沃特 mSv', factor: 1e-3 },
        { key: 'usv', name: '微希沃特 μSv', factor: 1e-6 },
        { key: 'rem', name: '雷姆 rem', factor: 0.01 },
        { key: 'mrem', name: '毫雷姆 mrem', factor: 1e-5 }
      ],
      defaults: ['msv', 'usv']
    },
    exposure: {
      label: '照射量',
      units: [
        { key: 'ckg', name: '库仑/千克 C/kg', factor: 1 },
        { key: 'r', name: '伦琴 R', factor: 2.58e-4 },
        { key: 'mr', name: '毫伦琴 mR', factor: 2.58e-7 }
      ],
      defaults: ['ckg', 'r']
    },
    thermalConductivity: {
      label: '导热系数',
      units: [
        { key: 'wmK', name: '瓦/(米·开) W/(m·K)', factor: 1 },
        { key: 'mwmK', name: '毫瓦/(米·开) mW/(m·K)', factor: 1e-3 },
        { key: 'calscm', name: '卡/(秒·厘米·℃)', factor: 418.4 },
        { key: 'btuhftf', name: 'BTU/(时·英尺·℉)', factor: 1.730734666 }
      ],
      defaults: ['wmK', 'mwmK']
    },
    heatCapacity: {
      label: '热容',
      units: [
        { key: 'jk', name: '焦/开 J/K', factor: 1 },
        { key: 'kjk', name: '千焦/开 kJ/K', factor: 1e3 },
        { key: 'calk', name: '卡/开 cal/K', factor: 4.184 },
        { key: 'kcalk', name: '千卡/开 kcal/K', factor: 4184 }
      ],
      defaults: ['jk', 'kjk']
    },
    specificHeat: {
      label: '比热容',
      units: [
        { key: 'jkgk', name: '焦/(千克·开) J/(kg·K)', factor: 1 },
        { key: 'kjkgk', name: '千焦/(千克·开) kJ/(kg·K)', factor: 1e3 },
        { key: 'calgc', name: '卡/(克·℃) cal/(g·℃)', factor: 4184 },
        { key: 'kcalkgc', name: '千卡/(千克·℃) kcal/(kg·℃)', factor: 4184 }
      ],
      defaults: ['jkgk', 'kjkgk']
    },
    thermalExpansion: {
      label: '线膨胀系数',
      units: [
        { key: 'perK', name: '1/开 1/K', factor: 1 },
        { key: 'perC', name: '1/℃ 1/℃', factor: 1 },
        { key: 'ppmK', name: 'ppm/K', factor: 1e-6 }
      ],
      defaults: ['perK', 'ppmK']
    },
    typography: {
      label: '字号/排版',
      units: [
        { key: 'pt', name: '点 pt', factor: 0.3527777778 },
        { key: 'pc', name: '派卡 pc', factor: 4.233333333 },
        { key: 'mm', name: '毫米 mm', factor: 1 },
        { key: 'cm', name: '厘米 cm', factor: 10 },
        { key: 'in', name: '英寸 in', factor: 25.4 },
        { key: 'px', name: '像素 px（96 dpi）', factor: 0.2645833333 }
      ],
      defaults: ['pt', 'mm']
    },
    astronomical: {
      label: '天文距离',
      units: [
        { key: 'au', name: '天文单位 AU', factor: 1.495978707e11 },
        { key: 'ly', name: '光年 ly', factor: 9.4607304725808e15 },
        { key: 'pc', name: '秒差距 pc', factor: 3.08567758149137e16 },
        { key: 'kpc', name: '千秒差距 kpc', factor: 3.08567758149137e19 },
        { key: 'mpc', name: '兆秒差距 Mpc', factor: 3.08567758149137e22 },
        { key: 'rsun', name: '太阳半径 R☉', factor: 6.957e8 },
        { key: 'rearth', name: '地球半径 R⊕', factor: 6.371e6 }
      ],
      defaults: ['au', 'ly']
    }
  };
  if (window.MOJ_CORE && window.MOJ_CORE.ingestUnits) {
    window.MOJ_CORE.ingestUnits(window.MOJU_UNITS_FULL, 'moju-units.js');
  }
})();
