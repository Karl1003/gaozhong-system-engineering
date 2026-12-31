export function renderPageStyles() {
  return `
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;background:#070d18;color:#e8eefc;font-family:"Microsoft YaHei","PingFang SC",sans-serif;line-height:1.6}
.p2-top{border-bottom:1px solid #1b2c4a;background:linear-gradient(180deg,#0b1424,#070d18)}
.p2-wrap{max-width:1180px;margin:0 auto;padding:0 20px}
.p2-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:14px;padding:22px 0 16px}
.p2-eyebrow{margin:0 0 6px;font-size:12px;letter-spacing:.14em;color:#5ad1e6;font-weight:700}
.p2-title{margin:0 0 6px;font-size:30px;line-height:1.2;letter-spacing:-.01em}
.p2-lead{margin:0;color:#93a6c8;font-size:13px}
.p2-src{font-size:11.5px;color:#6e84a8;text-align:right;line-height:1.8}
.p2-src code{color:#a9bcde;font-family:Consolas,"Cascadia Mono",monospace}
.p2-hero{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:4px 0 22px}
.p2-panel{background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:16px}
.p2-panel h2{margin:0 0 10px;font-size:13px;color:#93a6c8;font-weight:600;letter-spacing:.04em}
.p2-count-panel{background:radial-gradient(120% 90% at 10% 0%,rgba(90,209,230,.18),transparent 55%),#0f1a2d;border-color:#2a5470}
.p2-bigdays{display:flex;align-items:baseline;gap:8px;margin:2px 0 6px}
.p2-bigdays strong{font-size:52px;line-height:1;color:#5ad1e6;font-variant-numeric:tabular-nums}
.p2-bigdays span{font-size:14px;color:#a9bcde}
.p2-dates{font-size:12px;color:#93a6c8;line-height:1.8}
.p2-dates b{color:#e8eefc;font-weight:600}
.p2-est{margin-top:8px;display:inline-block;padding:2px 8px;border:1px solid #7a5a2a;border-radius:999px;color:#f0c37e;font-size:11px;background:rgba(240,195,126,.08)}
.p2-task{display:none;background:#0a1526;border:1px solid #1f3558;border-radius:12px;padding:12px}
.p2-task.is-on{display:block}
.p2-task-title{font-size:15px;font-weight:700;margin-bottom:8px;line-height:1.5}
.p2-task-meta{display:flex;flex-wrap:wrap;gap:6px}
.p2-tag{font-size:11px;padding:1px 8px;border:1px solid #2a4470;border-radius:999px;color:#a9bcde}
.p2-tag--unit{border-color:#2c7a86;color:#5ad1e6}
.p2-task-btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.p2-task-note{margin:9px 0 0;font-size:11.5px;color:#6e84a8}
.p2-scope-list{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px}
.p2-scope{font-size:11.5px;background:#0a1526;border:1px solid #1f3558;border-radius:999px;padding:2px 9px;color:#a9bcde}
.p2-scope b{color:#e8eefc;margin-right:7px}
.p2-stage-meta{font-size:12px;color:#93a6c8;line-height:1.9}
.p2-stage-meta b{color:#e8eefc}
.p2-section{margin:0 0 26px}
.p2-sec-head{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:10px;margin:0 0 12px}
.p2-sec-head h2{margin:0;font-size:20px;letter-spacing:.01em}
.p2-sec-head p{margin:0;font-size:12px;color:#93a6c8}
.p2-subject-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}
.p2-subject{background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:14px;display:flex;flex-direction:column;gap:9px;transition:border-color .15s ease,transform .15s ease}
.p2-subject:hover{border-color:#2a6a80;transform:translateY(-1px)}
.p2-subject-head{display:flex;align-items:center;gap:8px}
.p2-sname{font-size:16px;font-weight:800;color:#e8eefc}
.p2-code{font-family:Consolas,monospace;font-size:11.5px;color:#5ad1e6;background:rgba(90,209,230,.09);border:1px solid #24576a;border-radius:999px;padding:1px 8px}
.p2-coverage{margin-left:auto;font-size:11.5px;border-radius:999px;padding:1px 8px;border:1px solid #2b6a4f;color:#7fe0a8;background:rgba(127,353,168,.08)}
.p2-coverage.is-gap{border-color:#8a552a;color:#f0b37e;background:rgba(240,179,126,.08)}
.p2-stitle{margin:0;font-size:15px;line-height:1.4}
.p2-book{margin:0;font-size:11.5px;color:#8094b5}
.p2-priority{background:#0a1526;border:1px solid #1f3558;border-left:3px solid #3a7f8d;border-radius:8px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}
.p2-priority--gap{border-left-color:#e08a4f}
.p2-priority--warn{border-left-color:#e0c04f}
.p2-priority-k{font-size:10.5px;letter-spacing:.08em;color:#6e84a8}
.p2-priority strong{font-size:12.5px;font-weight:700;line-height:1.45}
.p2-priority small{font-size:11px;color:#8094b5;line-height:1.45}
.p2-subject-meta{display:flex;flex-direction:column;gap:2px;font-size:11.5px;color:#93a6c8}
.p2-subject-meta b{color:#5ad1e6}
.p2-subject-actions{display:flex;gap:8px;margin-top:2px}
.p2-btn{appearance:none;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-btn:hover{border-color:#4e8fa5}
.p2-btn--primary{background:#164e5e;border-color:#2c7a86;color:#e9fbff}
.p2-btn--ghost{background:transparent;color:#93a6c8}
.p2-tabs{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px}
.p2-tab{appearance:none;border:1px solid #24395e;background:#0f1a2d;color:#93a6c8;border-radius:999px;padding:5px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-tab span{font-family:Consolas,monospace;font-size:10.5px;color:#5ad1e6;margin-left:4px}
.p2-tab.is-on{background:#164e5e;border-color:#2c7a86;color:#fff}
.p2-nine-panel{background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:16px}
.p2-nine-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
.p2-kicker{font-size:11.5px;color:#5ad1e6;letter-spacing:.04em}
.p2-nine-head h3{margin:2px 0 4px;font-size:20px}
.p2-nine-head .p2-sub{margin:0;font-size:11.5px;color:#93a6c8}
.p2-nine-count{text-align:right;flex:none}
.p2-nine-count strong{display:block;font-size:26px;line-height:1;color:#7fe0a8;font-variant-numeric:tabular-nums}
.p2-nine-count span{font-size:11px;color:#6e84a8}
.p2-face-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.p2-face{background:#0a1526;border:1px solid #1f3558;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:7px}
.p2-face header{display:flex;align-items:center;justify-content:space-between;gap:8px}
.p2-face h4{margin:0;font-size:13px;color:#a9bcde;font-weight:600}
.p2-fbadge{font-size:10.5px;padding:1px 7px;border:1px solid #2b6a4f;color:#7fe0a8;border-radius:999px;white-space:nowrap}
.p2-fbadge--gap{border-color:#8a552a;color:#f0b37e}
.p2-ftext{margin:0;font-size:13px;line-height:1.75;color:#e8eefc}
.p2-frefs{margin:auto 0 0;font-size:10.5px;color:#637898;line-height:1.55;word-break:break-all}
.p2-face.is-gap{border-style:dashed;border-color:#5f4a2f;background:#15151a}
.p2-face.is-gap .p2-fatag{margin:0;font-size:12px;font-weight:700;color:#f0b37e}
.p2-face.is-gap .p2-fexplain{margin:0;font-size:11.5px;color:#a99a86;line-height:1.65}
.p2-srcline{margin:10px 0 0;font-size:10.5px;color:#5d7192;word-break:break-all}
.p2-methods{--bg:#0e192b;--panel:#131f36;--tx:#e8eefc;--tx2:#a9bcde;--tx3:#8599bb;--line:#29416c;--acc:#5ad1e6;--on:#06131f;background:#0f1a2d;border:1px solid #1f3558;border-radius:16px;padding:16px}
.p2-methods .em-card{box-shadow:none;background:#101c31;border-color:#29416c}
.p2-methods .em-block{background:#0c1627;border-color:#233a61}
.p2-methods .em-item{background:#101e35;border-color:#233a61}
.p2-mkpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;margin-bottom:12px}
.p2-mkpi{background:#0a1526;border:1px solid #1f3558;border-radius:12px;padding:9px 10px}
.p2-mkpi strong{display:block;font-size:20px;line-height:1.15;color:#5ad1e6;font-variant-numeric:tabular-nums}
.p2-mkpi span{font-size:10.5px;color:#8094b5}
.p2-mtool{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.p2-coverbar{margin:0 0 12px;padding:11px 13px 10px;border:1px solid #8a6430;border-radius:12px;background:radial-gradient(120% 140% at 0% 0%,rgba(240,195,126,.13),transparent 60%),#0d1727}
.p2-coverbar-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;margin-bottom:7px}
.p2-coverbar-head b{font-size:12.5px;color:#f0c37e;letter-spacing:.04em}
.p2-coverbar-head span{font-size:12px;color:#b9cbe8}
.p2-coverbar-head strong{color:#fff;font-size:14px}
.p2-coverbar-track{height:6px;border-radius:999px;background:#0a1526;border:1px solid #29416c;overflow:hidden;margin-bottom:8px}
.p2-coverbar-track i{display:block;height:100%;background:linear-gradient(90deg,#2c7a86,#5ad1e6 55%,#f0c37e)}
.p2-coverchips{display:flex;flex-wrap:wrap;gap:5px}
.p2-coverchip{font-size:11px;border:1px solid #2c7a86;border-radius:999px;padding:2px 9px;color:#cfeef5;background:rgba(90,209,230,.07);font-variant-numeric:tabular-nums}
.p2-coverchip.is-full{color:#9fe0b4;border-color:#2f7a52;background:rgba(88,196,130,.1)}
.p2-coverchip.is-must{color:#ffe7bd;border-color:#8a6430;background:rgba(240,195,126,.1)}
.p2-coverchip em{font-style:normal;color:#f0c37e;margin-left:5px}
.p2-coverbar-qual{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px;margin-top:8px;padding-top:7px;border-top:1px dashed #29416c;font-size:11px;color:#93a6c8}
.p2-coverbar-qual b{color:#5ad1e6;font-size:11px;letter-spacing:.03em}
.p2-coverbar-qual strong{color:#e8eefc;font-variant-numeric:tabular-nums}
.p2-msearch{flex:1 1 240px;min-width:190px;height:34px;border:1px solid #29416c;border-radius:999px;background:#0a1526;color:#e8eefc;padding:0 13px;font:inherit;font-size:12px;outline:none}
.p2-msearch:focus{border-color:#5ad1e6}
.p2-mchips{display:flex;flex-wrap:wrap;gap:5px}
.p2-mchip{appearance:none;border:1px solid #29416c;background:#0a1526;color:#93a6c8;border-radius:999px;padding:4px 9px;font:inherit;font-size:11.5px;cursor:pointer}
.p2-mchip b{margin-left:4px;color:#5ad1e6;font-variant-numeric:tabular-nums}
.p2-mchip.is-on{background:#164e5e;border-color:#2c7a86;color:#fff}
.p2-mchip.is-on b{color:#fff}
.p2-lvchips{display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.p2-lvlabel{font-size:11px;color:#6f86aa}
.p2-lvchip{appearance:none;border:1px solid #4a3a24;background:#151320;color:#c8b590;border-radius:999px;padding:4px 9px;font:inherit;font-size:11.5px;cursor:pointer}
.p2-lvchip b{margin-left:4px;color:#f0c37e;font-variant-numeric:tabular-nums}
.p2-lvchip.is-on{background:#3a2f14;border-color:#8a6430;color:#fff}
.p2-lvchip.is-on b{color:#ffe7bd}
.p2-lvbadge{flex:none;font-size:10.5px;border-radius:999px;padding:1px 7px;border:1px solid #4a3a24;color:#e9cf9c;background:rgba(240,195,126,.1)}
.p2-lvbadge--must{color:#ffe7bd;border-color:#8a6430;background:rgba(240,195,126,.16)}
.p2-lvbadge--master{color:#bfe6ff;border-color:#2c5c86;background:rgba(90,170,230,.12)}
.p2-lvbadge--know{color:#b8c7dc;border-color:#3d506c;background:rgba(140,160,190,.1)}
.p2-lvhint{margin:6px 0 9px;font-size:11.5px;color:#a9bcde;border-left:2px solid #8a6430;padding:4px 9px;background:rgba(240,195,126,.05)}
.p2-lvhint b{color:#f0c37e;margin-right:7px}
.p2-qual-review{margin-left:auto;color:#9edfea;font-size:11px;white-space:nowrap}
.p2-qual-review strong{color:#fff}
.p2-audit{margin:0 0 12px;border:1px solid #2a4470;border-radius:12px;background:linear-gradient(135deg,rgba(40,87,140,.18),rgba(10,24,40,.55)),#0b1628;padding:0 12px}
.p2-audit>summary{cursor:pointer;list-style:none;display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;padding:10px 0;font-size:11.5px;color:#93a6c8}
.p2-audit>summary::-webkit-details-marker{display:none}
.p2-audit>summary::before{content:"▸";color:#8bb8e8}
.p2-audit[open]>summary::before{content:"▾"}
.p2-audit>summary b{font-size:12px;color:#8bb8e8;letter-spacing:.04em}
.p2-audit>summary strong{color:#e8eefc}
.p2-audit-body{padding:0 0 12px;border-top:1px dashed #29416c}
.p2-audit-scope{margin:9px 0 10px;font-size:11px;line-height:1.7;color:#93a6c8}
.p2-audit-sec{margin-top:10px}
.p2-audit-sec h4{margin:0 0 6px;font-size:12px;color:#5ad1e6}
.p2-audit-sec h4 small{margin-left:8px;font-weight:400;font-size:10.5px;color:#8094b5}
.p2-audit-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.p2-audit-item{border:1px solid #233a61;border-radius:10px;background:#081321;padding:8px 10px}
.p2-audit-row{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:11.5px;color:#dbe6fb}
.p2-audit-row code{font-family:Consolas,monospace;font-size:10.5px;color:#6f86aa}
.p2-audit-len{color:#8094b5;font-size:10.5px}
.p2-audit-pass{color:#7fe0a8;font-size:10.5px}
.p2-audit-open{margin-left:auto;appearance:none;border:1px solid #2c6a7a;background:#102b3d;color:#9edfea;border-radius:999px;padding:1px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-audit-core{margin:6px 0 3px;font-size:12px;line-height:1.7;color:#dbe6fb}
.p2-audit-note{margin:0;font-size:11px;line-height:1.65;color:#9fe0b4}
.p2-lvprogress{color:#9edfea}
.p2-tlv{margin:8px 0 0;padding:7px 10px;border:1px solid #2a4470;border-radius:10px;background:rgba(40,87,140,.16);font-size:11.5px;line-height:1.65;color:#cfe0f7}
.p2-tlv b{color:#f0c37e;margin-right:7px}
.p2-moda-tags .p2-lvbadge{font-size:11px;padding:1px 8px}
.p2-mcheck{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:#93a6c8;cursor:pointer}
.p2-mstat{font-size:11.5px;color:#93a6c8;min-width:98px;text-align:right;font-variant-numeric:tabular-nums}
.p2-mbar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;font-size:11.5px;color:#8094b5}
.p2-mbar button{appearance:none;border:1px solid #29416c;background:#0a1526;color:#a9bcde;border-radius:999px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-mrow{background:#101c31;border:1px solid #233a61;border-radius:12px;margin-bottom:7px;overflow:hidden}
.p2-mrow[open]{border-color:#2c7a86}
.p2-msum{list-style:none;display:flex;align-items:center;gap:9px;padding:9px 12px;cursor:pointer;font-size:12.5px}
.p2-msum::-webkit-details-marker{display:none}
.p2-msum::before{content:"▸";color:#5ad1e6;font-size:11px;flex:none;transition:transform .15s ease}
.p2-mrow[open] .p2-msum::before{transform:rotate(90deg)}
.p2-msubject{flex:none;font-size:11px;font-weight:700;background:#164e5e;color:#e9fbff;border-radius:999px;padding:1px 8px}
.p2-mname{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:700}
.p2-mmeta{flex:none;display:inline-flex;gap:7px;color:#6f86aa;font-size:11px}
.p2-mmeta code{font-family:Consolas,monospace}
.p2-mcounts{flex:none;display:inline-flex;gap:4px}
.p2-mcounts span{font-size:10.5px;border:1px solid #29416c;border-radius:999px;padding:1px 6px;color:#93a6c8}
.p2-mcounts .p2-mmiss{border-color:#a05a31;color:#f0b37e}
.p2-mbody{padding:0 10px 10px;border-top:1px solid #1f3558}
.p2-mbody .em-card{margin:10px auto 0}
.p2-mempty{display:none;text-align:center;color:#8094b5;padding:28px 10px;font-size:13px}
.p2-mcounts .p2-epill{border-color:#2c7a86;color:#5ad1e6;background:rgba(90,209,230,.08)}
.p2-essence{border:1px solid #2c7a86;background:radial-gradient(110% 80% at 0% 0%,rgba(90,209,230,.13),transparent 55%),#0a1828;border-radius:12px;padding:12px;margin:10px auto 0}
.p2-ehead{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:8px}
.p2-elabel{font-size:11px;font-weight:800;letter-spacing:.12em;color:#06131f;background:#5ad1e6;border-radius:999px;padding:2px 9px}
.p2-ebadge{font-size:10.5px;color:#9edfea;border:1px solid #2c6a7a;border-radius:999px;padding:1px 8px}
.p2-ebadge--curated{color:#f0c37e;border-color:#8a6430;background:rgba(240,195,126,.08)}
.p2-eliner{margin:0 0 10px;font-size:15px;line-height:1.75;font-weight:700;color:#f2fbff;letter-spacing:.01em}
.p2-eliner span{display:inline-block;font-size:10.5px;font-weight:700;color:#5ad1e6;border:1px solid #2c6a7a;border-radius:999px;padding:1px 7px;margin-right:7px;vertical-align:2px;letter-spacing:.06em}
.p2-egrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
.p2-eblock{background:#081321;border:1px solid #233a61;border-radius:10px;padding:10px}
.p2-eblock h4{margin:0 0 6px;font-size:11.5px;color:#5ad1e6;letter-spacing:.05em;font-weight:700}
.p2-eblock ul{margin:0;padding-left:16px;font-size:12px;line-height:1.7;color:#dbe6fb}
.p2-eblock li{margin-bottom:3px}
.p2-osteps{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:5px}
.p2-osteps li{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.65;color:#e8eefc}
.p2-osteps b{flex:none;width:18px;height:18px;border-radius:50%;background:#164e5e;border:1px solid #2c7a86;color:#9edfea;font-size:10.5px;display:inline-flex;align-items:center;justify-content:center;margin-top:2px}
.p2-esub{margin:7px 0 3px;font-size:10.5px;color:#6e84a8;letter-spacing:.04em}
.p2-egap{margin:7px 0 0;font-size:11px;line-height:1.6;color:#8a7a66;border-top:1px dashed #3a3227;padding-top:6px}
.p2-enote{margin:8px 0 0;font-size:10.5px;line-height:1.6;color:#6e84a8}
.p2-elen{margin-left:auto;font-size:10.5px;color:#6e84a8}
.p2-ebadge--fix{color:#9fe0b4;border-color:#2f7a52;background:rgba(88,196,130,.1)}
.p2-acore{position:relative;margin:0 0 10px;padding:11px 12px 10px;border:1px solid #8a6430;border-radius:10px;background:radial-gradient(120% 140% at 0% 0%,rgba(240,195,126,.18),transparent 60%),#101a23}
.p2-abadge{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.08em;color:#1d1204;background:#f0c37e;border-radius:999px;padding:1px 8px;margin-bottom:5px}
.p2-acore p{margin:0;font-size:15.5px;line-height:1.75;font-weight:800;color:#fff4df}
.p2-srcore{position:relative;margin:0 0 10px;padding:10px 12px 9px;border:1px solid #2f6d7a;border-radius:10px;background:linear-gradient(135deg,rgba(42,125,140,.25),rgba(8,24,34,.72))}
.p2-sbadge{display:inline-block;font-size:10.5px;font-weight:800;letter-spacing:.06em;color:#04222a;background:#7bdce8;border-radius:999px;padding:1px 8px;margin-bottom:5px}
.p2-srcore p{margin:0;font-size:14.5px;line-height:1.72;font-weight:700;color:#e8fbff}
.p2-srcquote{margin:-4px 0 10px;padding:7px 10px;border-left:3px solid #4f9eb5;background:rgba(18,44,60,.55);border-radius:0 8px 8px 0;font-size:11.5px;line-height:1.65;color:#a9cfe0}
.p2-srcquote span{font-weight:700;color:#7bdce8;margin-right:6px}
.p2-epill{display:inline-block;margin-left:7px;font-size:10px;font-style:normal;font-weight:600;color:#7ea0c6;border:1px solid #2a4470;border-radius:999px;padding:1px 6px;vertical-align:2px;white-space:nowrap}
.p2-coord{margin:0 0 10px;padding:10px 11px;border:1px solid #2a4470;border-radius:10px;background:linear-gradient(135deg,rgba(40,87,140,.26),rgba(10,24,40,.7))}
.p2-cchead{display:flex;align-items:center;gap:8px;margin-bottom:7px}
.p2-clabel{font-size:10.5px;font-weight:800;letter-spacing:.08em;color:#06131f;background:#8bb8e8;border-radius:999px;padding:1px 8px}
.p2-chint{font-size:10.5px;color:#8ea6c8}
.p2-cgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:0}
.p2-citem{display:flex;gap:8px;align-items:flex-start;padding:5px 8px;border:1px solid #20385a;border-radius:8px;background:rgba(7,19,33,.62)}
.p2-citem--wide{grid-column:1 / -1;border-color:#825f31;background:rgba(40,29,14,.52)}
.p2-citem dt{flex:none;font-size:10.5px;font-weight:700;color:#8bb8e8;letter-spacing:.05em;line-height:1.65;white-space:nowrap}
.p2-citem--wide dt{color:#f0c37e}
.p2-citem dd{margin:0;font-size:12px;line-height:1.68;color:#dbe6fb}
.p2-elecoord{margin:0 0 4px!important;padding:6px 8px;border-left:2px solid #8bb8e8;background:rgba(40,87,140,.16);border-radius:0 6px 6px 0;font-size:11.5px!important;color:#cfe0f7!important}
.p2-electure{margin:9px 0 0;background:#081321;border:1px solid #233a61;border-radius:10px;padding:8px 10px}
.p2-electure summary{cursor:pointer;font-size:12px;font-weight:700;color:#9edfea;list-style:none}
.p2-electure summary::-webkit-details-marker{display:none}
.p2-electure summary::before{content:"▸ ";color:#5ad1e6}
.p2-electure[open] summary::before{content:"▾ "}
.p2-electure summary span{font-weight:400;color:#6e84a8;font-size:11px;margin-left:6px}
.p2-elec-body{margin-top:8px;display:flex;flex-direction:column;gap:6px}
.p2-elec-body p{margin:0;font-size:12px;line-height:1.75;color:#dbe6fb}
.p2-elec-body b{color:#5ad1e6;margin-right:6px}
.p2-talkbar{display:flex;flex-wrap:wrap;align-items:center;gap:10px 14px;justify-content:space-between;margin:0 0 12px;padding:14px 16px;border:1px solid #2c7a86;border-radius:16px;background:radial-gradient(120% 160% at 0% 0%,rgba(90,209,230,.22),transparent 55%),radial-gradient(90% 120% at 100% 100%,rgba(240,195,126,.12),transparent 50%),#0b1a2c}
.p2-talkintro{display:flex;gap:10px;align-items:center;min-width:260px;flex:1 1 320px}
.p2-talkbadge{flex:none;width:36px;height:36px;border-radius:50%;background:#5ad1e6;color:#06131f;font-weight:900;font-size:18px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px rgba(90,209,230,.12)}
.p2-talkintro b{display:block;font-size:15px}
.p2-talkintro p{margin:2px 0 0;font-size:11.5px;color:#93a6c8;line-height:1.55}
.p2-talkcontrols{display:flex;flex-wrap:wrap;gap:6px;align-items:center;flex:1 1 380px}
.p2-talkq{flex:1 1 230px;min-width:200px;height:36px;border:1px solid #2c7a86;border-radius:999px;background:#071321;color:#e8eefc;padding:0 14px;font:inherit;font-size:12.5px;outline:none}
.p2-talkq:focus{border-color:#5ad1e6;box-shadow:0 0 0 3px rgba(90,209,230,.12)}
.p2-talkcontrols .p2-btn{appearance:none;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-talkcontrols .p2-btn--primary{background:#164e5e;border-color:#2c7a86;color:#e9fbff}
.p2-talkmeta{flex:1 0 100%;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;border-top:1px dashed #233a61;padding-top:8px;font-size:11px;color:#8094b5}
.p2-talkmeta button{appearance:none;border:1px solid #29416c;background:transparent;color:#6e84a8;border-radius:999px;padding:2px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-talkerr{color:#f0b37e}
body.p2-modal-open{overflow:hidden}
.p2-modal[hidden]{display:none}
.p2-modal{position:fixed;inset:0;z-index:200;display:flex;align-items:center;justify-content:center;padding:18px}
.p2-modal-backdrop{position:absolute;inset:0;background:rgba(2,7,15,.84);backdrop-filter:blur(3px)}
.p2-modal-dialog{position:relative;width:min(880px,96vw);max-height:88vh;overflow:auto;background:radial-gradient(110% 70% at 0% 0%,rgba(90,209,230,.12),transparent 55%),#0b1729;border:1px solid #2c7a86;border-radius:18px;padding:18px;box-shadow:0 24px 80px rgba(0,0,0,.55)}
.p2-modal-head{display:flex;justify-content:space-between;gap:12px;align-items:flex-start;margin-bottom:6px}
.p2-modal-head h3{margin:6px 0 0;font-size:21px;line-height:1.3}
.p2-moda-tags{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.p2-moda-tools{display:flex;align-items:center;gap:8px;flex:none}
.p2-talkprog{font-size:11px;color:#93a6c8}
.p2-xbtn{width:32px;height:32px;border-radius:50%;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;font-size:20px;line-height:1;cursor:pointer}
.p2-xbtn:hover{border-color:#5ad1e6}
.p2-modal-tabs{display:flex;gap:6px;margin:10px 0 12px}
.p2-modal-tabs button{appearance:none;border:1px solid #29416c;background:#0a1526;color:#93a6c8;border-radius:999px;padding:5px 14px;font:inherit;font-size:12px;cursor:pointer}
.p2-modal-tabs button.is-on{background:#164e5e;border-color:#2c7a86;color:#fff}
.p2-talkpane[hidden],.p2-quizcard[hidden],.p2-markrow [hidden]{display:none}
.p2-talkscript{display:flex;flex-direction:column;gap:8px}
.p2-talkscript p{margin:0;background:#081321;border:1px solid #233a61;border-radius:10px;padding:10px 12px;font-size:13px;line-height:1.8;color:#e8eefc}
.p2-talkscript b{display:inline-block;color:#5ad1e6;font-size:11.5px;border:1px solid #2c6a7a;border-radius:999px;padding:0 8px;margin-right:8px;vertical-align:1px;white-space:nowrap}
.p2-moda-actions{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px}
.p2-moda-actions button,.p2-markrow button{appearance:none;border:1px solid #2a4470;background:#12223a;color:#dbe6fb;border-radius:999px;padding:6px 12px;font:inherit;font-size:12px;cursor:pointer}
.p2-moda-actions button:hover,.p2-markrow button:hover{border-color:#4e8fa5}
.p2-moda-actions .p2-btn--primary,.p2-markrow .p2-btn--primary{background:#164e5e;border-color:#2c7a86;color:#e9fbff}
.p2-moda-actions .p2-btn--ghost,.p2-markrow .p2-btn--ghost{background:transparent;color:#93a6c8}
.p2-talkmsg{font-size:11.5px;color:#7fe0a8}
.p2-quizcard{background:#081321;border:1px dashed #2c6a7a;border-radius:12px;padding:14px}
.p2-quizhint{margin:0 0 4px;color:#5ad1e6;font-weight:700;font-size:13px}
.p2-quizname{margin:0 0 8px;font-size:16px;font-weight:800}
.p2-quizprompts{margin:0 0 12px 18px;font-size:13px;line-height:1.9;color:#dbe6fb}
.p2-quizgoal{margin:0 0 8px;padding:5px 9px;border-left:2px solid #8a6430;background:rgba(240,195,126,.06);font-size:12px;line-height:1.65;color:#ffe7bd}
.p2-rubric{margin:0 0 12px;padding:10px 12px;border:1px solid #8a6430;border-radius:12px;background:rgba(240,195,126,.06)}
.p2-rubric-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:8px;margin-bottom:7px;font-size:12px}
.p2-rubric-head b{color:#f0c37e}
.p2-rubric-head span{color:#cfe0f7}
.p2-rubric-head em{margin-left:auto;font-style:normal;color:#ffe7bd;font-variant-numeric:tabular-nums}
.p2-rubric-items{display:flex;flex-direction:column;gap:5px}
.p2-rubric-item{display:flex;gap:7px;align-items:flex-start;font-size:12.5px;line-height:1.6;color:#e8eefc;cursor:pointer}
.p2-rubric-item input{flex:none;margin-top:3px;accent-color:#f0c37e}
.p2-rubric-last{margin:7px 0 0;font-size:11px;color:#ffc9a3}
.p2-rubric-tip{margin:7px 0 0;font-size:10.5px;color:#93a6c8;line-height:1.6}
.p2-selfcheck{margin:0 0 18px;border:1px solid #1e3558;border-radius:14px;background:#0c1a2e;overflow:hidden}
.p2-selfcheck>summary{cursor:pointer;padding:10px 14px;font-size:12.5px;color:#cfe0f7;display:flex;flex-wrap:wrap;gap:8px;align-items:center;list-style:none}
.p2-selfcheck>summary::-webkit-details-marker{display:none}
.p2-selfcheck>summary:before{content:'▸';color:#5ad1e6}
.p2-selfcheck[open]>summary:before{content:'▾'}
.p2-selfcheck>summary b{color:#f0c37e}
.p2-gapstat{color:#ffe7bd;font-size:11.5px}
.p2-gaplist{padding:0 14px 12px;display:flex;flex-direction:column;gap:6px}
.p2-gapempty{margin:0;font-size:11.5px;color:#7d93b8;line-height:1.7}
.p2-gapitem{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 10px;border:1px solid #233a61;border-radius:10px;background:#081321}
.p2-gapinfo{display:flex;flex-wrap:wrap;align-items:center;gap:6px;font-size:12px;color:#e8eefc;min-width:0}
.p2-gapinfo b{font-size:12.5px}
.p2-gapinfo em{font-style:normal;color:#ffc9a3;font-size:11.5px}
.p2-gapopen{appearance:none;border:1px solid #2c7a86;background:#164e5e;color:#e9fbff;border-radius:999px;padding:4px 10px;font:inherit;font-size:11.5px;cursor:pointer;white-space:nowrap}
.p2-drillbar{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding:4px 14px 10px;border-bottom:1px solid #1a3050}
.p2-drillbtn{appearance:none;border:1px solid #2c7a86;background:#0d2a36;color:#dff8ff;border-radius:999px;padding:5px 12px;font:inherit;font-size:11.5px;cursor:pointer}
.p2-drillbtn:disabled{opacity:.4;cursor:not-allowed}
.p2-drillbtn.is-on{background:#1d6a7a;border-color:#5ad1e6;color:#fff}
.p2-drillinfo{font-size:11.5px;color:#8fb0d6}
.p2-gaptop{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-left:auto}
.p2-gaptoplab{font-size:10.5px;color:#6f87ad}
.p2-gaptop button{appearance:none;border:1px solid #8a5a2a;background:#2b1d0e;color:#ffe0b0;border-radius:999px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-gaptop button.is-on{background:#8a4b16;border-color:#ffc06b;color:#fff}
.p2-gapsubj{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:2px 14px 8px;border-bottom:1px solid #17304f}
.p2-gapsubjlab{font-size:10.5px;color:#6f87ad}
.p2-gapsubj button{appearance:none;border:1px solid #2c5a86;background:#0f2438;color:#c9e2ff;border-radius:999px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-gapsubj button.is-on{background:#1d5a76;border-color:#5ad1e6;color:#fff}
.p2-gapsubj button.p2-gapclear{margin-left:auto;border-color:#8a4b2a;background:#2b150e;color:#ffd0bd}
.p2-gapsubj button.p2-gapclear.is-armed{border-color:#ff9b7a;background:#4a1e12;color:#fff}
.p2-gapconfirm{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 14px 8px;padding:5px 8px;border:1px solid #8a5a2a;border-radius:3px;background:#22150c;color:#ffd9b8;font-size:11px;line-height:1.6}
.p2-gapconfirm[hidden]{display:none}
.p2-gapconfirm button{appearance:none;border:1px solid #2c5a86;background:#0f2c45;color:#d8ecff;border-radius:2px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-gapconfirm button[data-gap-clear-yes]{border-color:#a4482e;background:#4a1c10;color:#ffe3d8}
.p2-gapmsg{margin:0 14px 8px;font-size:11px;color:#8fe0a4;line-height:1.6}
.p2-gapmsg[hidden]{display:none}
.p2-chainprog{padding:5px 14px 8px;font-size:11.5px;color:#9fc4ff;background:#0b1b30;border-bottom:1px solid #17304f}
.p2-chainprog.is-done{color:#8fe0a4}
.p2-chainprog.is-pending{color:#ffd58a}
.p2-drillbtn--resume{border-color:#8a5a2a;background:#2b1d0e;color:#ffe0b0}
.p2-today3{margin:10px 14px 4px;padding:8px;border:1px solid #6d5320;border-radius:12px;background:linear-gradient(180deg,#1d2338,#111a2c)}
.p2-todayhead{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.p2-todayhead b{display:block;font-size:13px;color:#ffd98a}
.p2-todayhead span{display:block;font-size:10.5px;color:#8fa6c8;margin-top:2px}
.p2-todayactions{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.p2-todaymodes{display:inline-flex;gap:3px;padding:2px;border:1px solid #2c4468;border-radius:5px;background:#0b1729}
.p2-todaymodes button{appearance:none;border:0;background:transparent;color:#9fb8d9;border-radius:2px;padding:3px 8px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-todaymodes button.is-on{background:#244a76;color:#eaf4ff}
.p2-todaysubject{font-style:normal;font-size:10px;color:#7fb0e6;border:1px solid #2a4a70;border-radius:3px;padding:1px 4px}
.p2-todaychain{appearance:none;border:1px solid #a8621c;background:#3a220d;color:#ffe1b5;border-radius:3px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-todaylist{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px}
.p2-todayitem{display:flex;align-items:center;gap:8px;padding:6px 8px;border:1px solid #253a5c;border-radius:3px;background:#0b1729}
.p2-todayrank{flex:0 0 20px;height:20px;line-height:20px;text-align:center;border-radius:50%;background:#8a4b16;color:#fff;font-size:11px;font-weight:700}
.p2-todayinfo{flex:1;min-width:0;display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.p2-todayinfo b{font-size:12px;color:#eaf3ff}
.p2-todayinfo em{font-size:10.5px;color:#b7c9e6;font-style:normal}
.p2-todayopen{appearance:none;border:1px solid #3b8f6a;background:#103626;color:#b9f4d2;border-radius:3px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-todaynotice{margin:0 0 8px;padding:5px 8px;border:1px solid #2f6a4c;border-radius:3px;background:#0e2a1d;color:#a6e8be;font-size:11px;line-height:1.6}
.p2-todaynew{font-style:normal;font-size:10px;font-weight:700;color:#0c2416;background:#8fe0a4;border-radius:3px;padding:1px 5px}
.p2-todaylog{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:7px 14px 9px;font-size:11.5px;color:#a9c0e0;background:#0a1729;border-bottom:1px solid #17304f;line-height:1.6}
.p2-todaylog b{color:#8fe0a4}
.p2-todaylog em{font-style:normal;color:#ffd58a}
.p2-todaylogchip{font-size:10.5px;border:1px solid #2a4a70;border-radius:3px;padding:1px 5px;background:#0e2138;color:#d8e9ff}
.p2-todaylogtools{display:flex;flex-wrap:wrap;align-items:center;gap:7px;flex:1 0 100%}
.p2-todaylogcopy{appearance:none;border:1px solid #2c7a86;background:#0f2c3e;color:#dff8ff;border-radius:3px;padding:3px 9px;font:inherit;font-size:10.5px;cursor:pointer}
.p2-todaylogcopy:hover{border-color:#5ad1e6}
.p2-todaylogcopy--md{border-color:#3f6b9a;background:#10233d;color:#d9e9ff}
.p2-todaylogmsg{font-size:10.5px;color:#8fb0d6}
.p2-todaylogmsg.is-ok{color:#8fe0a4}
.p2-week{flex:1 0 100%;display:flex;gap:5px;align-items:flex-end;padding:5px 0 2px;border-top:1px dashed #1a3050}
.p2-weekcol{appearance:none;background:transparent;border:0;padding:2px 0 0;font:inherit;color:inherit;cursor:pointer;flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:2px;border-radius:3px}
.p2-weekcol:hover{background:rgba(90,209,230,.08)}
.p2-weekcol:focus-visible{outline:2px solid #ffd58a;outline-offset:1px}
.p2-weekcol.is-on{box-shadow:inset 0 0 0 1px #5ad1e6;background:rgba(90,209,230,.10)}
.p2-weekhint{flex:1 0 100%;font-size:10px;color:#6f87ad;line-height:1.5;margin:0}
.p2-weekday{flex:1 0 100%;display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:6px 8px;border:1px solid #2a4a70;border-radius:3px;background:#0c1e34;font-size:11px;color:#b8cdea;line-height:1.6}
.p2-weekday[hidden]{display:none}
.p2-weekday b{color:#ffd58a;font-size:11px}
.p2-weekday span{color:#8fe0a4;font-size:10.5px}
.p2-weekday em{font-style:normal;color:#a9c0e0;font-size:10.5px}
.p2-weekcol b{font-size:10px;color:#8fe0a4;line-height:1}
.p2-weekcol i{display:block;width:100%;max-width:28px;border-radius:3px 3px 0 0;background:linear-gradient(180deg,#5ad1e6,#2a6f8a)}
.p2-weekcol.is-today i{background:linear-gradient(180deg,#ffd58a,#c47a2c)}
.p2-weekcol.is-zero i{background:#1a3050}
.p2-weekcol.is-zero b{color:#5b7195}
.p2-weekcol span{font-size:9.5px;color:#7f96b8;white-space:nowrap}
.p2-weekhist{flex:1 0 100%;font-size:11px;color:#9db6d9}
.p2-weekhist summary{cursor:pointer;color:#9fc4ff}
.p2-weekhist ul{list-style:none;margin:5px 0 0;padding:0;display:flex;flex-direction:column;gap:3px}
.p2-weekhist li{display:flex;flex-wrap:wrap;align-items:baseline;gap:5px;padding:3px 6px;border:1px solid #1d3658;border-radius:3px;background:#0a1a2c}
.p2-weekhist li.is-today{border-color:#8a6430;background:#1a1c2a}
.p2-weekhist li b{color:#d9ecff;font-size:10.5px}
.p2-weekhist li span{color:#8fe0a4;font-size:10.5px}
.p2-weekhist li em{font-style:normal;color:#9fb8d9;font-size:10.5px}
.p2-todaylogtext{margin:0 14px 8px}
.p2-todaylogtext[hidden]{display:none}
.p2-backupbar{display:flex;flex-wrap:wrap;align-items:center;gap:7px;padding:9px 14px 8px;border-top:1px solid #17304f;background:#081422}
.p2-backupbar button,.p2-backupfile{appearance:none;border:1px solid #2c5a86;background:#0f2c45;color:#d8ecff;border-radius:3px;padding:4px 10px;font:inherit;font-size:11px;cursor:pointer}
.p2-backupbar button:hover,.p2-backupfile:hover{border-color:#5ad1e6}
.p2-backupmsg{font-size:11px;color:#8fb0d6;line-height:1.6;flex:1;min-width:180px}
.p2-backupmsg.is-ok{color:#8fe0a4}
.p2-backupmsg.is-err{color:#ffb3a7}
.p2-backuptext{display:block;width:calc(100% - 28px);margin:0 14px 12px;min-height:52px;max-height:140px;border:1px solid #22406a;border-radius:3px;background:#06101d;color:#bcd2ef;font:11px/1.5 Consolas,monospace;padding:7px 8px;box-sizing:border-box}
.p2-markrow button:disabled{opacity:.45;cursor:not-allowed}
.p2-quizcard .p2-btn--primary{appearance:none;border:1px solid #2c7a86;background:#164e5e;color:#e9fbff;border-radius:999px;padding:6px 14px;font:inherit;font-size:12.5px;cursor:pointer}
.p2-markrow{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;font-size:12px;color:#93a6c8}
.p2-foot{border-top:1px solid #1b2c4a;margin-top:20px;padding:16px 0 34px;color:#6e84a8;font-size:11.5px;line-height:1.85}
.p2-foot code{color:#a9bcde;font-family:Consolas,monospace}
.p2-zonebar{position:sticky;top:8px;z-index:40;margin:0 0 14px;padding:8px;border:1px solid #1e3558;border-radius:16px;background:rgba(8,16,30,.94);box-shadow:0 10px 30px rgba(0,0,0,.28)}
.p2-zone-tabs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
.p2-ztab{appearance:none;border:1px solid #183150;border-radius:12px;background:#0b182b;color:#cfe0f7;padding:9px 11px 8px;text-align:left;font:inherit;cursor:pointer;min-width:0;transition:border-color .15s,background .15s}
.p2-ztab:hover{border-color:#3f6b9a;background:#10233d}
.p2-ztab b{display:flex;align-items:center;gap:5px;font-size:13.5px;color:#eaf5ff;font-weight:700;line-height:1.25}
.p2-ztab span{display:block;font-size:10.5px;color:#85a0c4;line-height:1.45;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p2-ztab .p2-zcount{font-style:normal;font-weight:600;font-size:10px;color:#ffd58a;border:1px solid #4b3d25;background:#231c10;border-radius:999px;padding:0 6px;line-height:1.65;margin-left:auto}
.p2-ztab.is-on{border-color:#4d86b8;background:linear-gradient(180deg,#173453,#0e2039);box-shadow:inset 0 0 0 1px rgba(90,209,230,.15)}
.p2-ztab.is-on b{color:#fff}
.p2-ztab.is-on span{color:#b5d3ef}
.p2-ztab:focus-visible{outline:2px solid #ffd58a;outline-offset:2px}
.p2-zonehint{font-size:10.5px;color:#7e98bc;padding:6px 4px 0;line-height:1.4}
.p2-zone[hidden]{display:none}
.p2-zone{scroll-margin-top:120px}
.p2-ov{padding:2px 0 4px}
.p2-ov-start{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 12px}
.p2-ov-startlabel{font-size:11.5px;color:#8aa4c4;margin-right:2px}
.p2-ovbtn{appearance:none;border:1px solid #2a4d78;border-radius:999px;background:#0e2238;color:#d6e8fb;padding:5px 13px;font:inherit;font-size:12px;cursor:pointer}
.p2-ovbtn:hover{border-color:#5ad1e6;color:#fff}
.p2-ovbtn--primary{border-color:#8a6b3a;background:#2a2010;color:#ffe1ae}
.p2-ovbtn em{font-style:normal;color:#ffd58a;margin-left:3px}
.p2-ov-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:0 0 12px}
.p2-ovkpi{position:relative;border:1px solid #1e3558;border-radius:14px;background:linear-gradient(180deg,#0d1d33,#0b1729);padding:11px 14px 10px;min-width:0;overflow:hidden}
.p2-ovkpi:after{content:'';position:absolute;right:-18px;top:-18px;width:64px;height:64px;border-radius:50%;background:rgba(90,209,230,.06)}
.p2-ovkpi b{display:block;font-size:11.5px;color:#8aa4c4;font-weight:600;letter-spacing:.03em}
.p2-ovkpi strong{display:block;font-size:30px;line-height:1.15;color:#f0c37e;margin:2px 0 0;font-variant-numeric:tabular-nums}
.p2-ovkpi span{display:block;font-size:10.5px;color:#87a2c5;line-height:1.45}
.p2-ovkpi span em{font-style:normal;color:#f0c37e}
.p2-ovkpi--ok strong{color:#7de3b6}
.p2-ovkpi--stuck strong{color:#ffb36b}
.p2-ovkpi--due strong{color:#7fd7ee}
.p2-ov-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.p2-ovcard{border:1px solid #1e3558;border-radius:14px;background:#0c1a2e;padding:11px 14px 12px;min-width:0}
.p2-ovcard-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:0 0 8px}
.p2-ovcard-head h3{margin:0;font-size:13.5px;color:#f0c37e;letter-spacing:.01em}
.p2-ovskey{font-size:10px;color:#7d97bb;border:1px solid #223f64;border-radius:999px;padding:1px 7px;white-space:nowrap}
.p2-ovsub{display:grid;grid-template-columns:44px minmax(0,1fr) 128px;gap:8px;align-items:center;width:100%;background:transparent;border:0;border-top:1px dashed #1a3152;padding:7px 2px;color:#cfe0f7;font:inherit;font-size:12px;text-align:left;cursor:pointer}
.p2-ovsub:first-child{border-top:0}
.p2-ovsub:hover{background:#10233b}
.p2-ovsub b{color:#e8f3ff;font-weight:600}
.p2-ovbar{display:flex;height:7px;border-radius:999px;background:#132842;overflow:hidden;margin:0 0 3px}
.p2-ovbar i{display:block;height:100%}
.p2-ovbar .ok{background:#38b98a}
.p2-ovbar .st{background:#e8964a}
.p2-ovsub em{display:block;font-style:normal;font-size:10px;color:#829dbf;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p2-ovboard{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 8px;align-items:center;width:100%;background:transparent;border:0;border-top:1px dashed #1a3152;padding:7px 2px;color:#cfe0f7;font:inherit;text-align:left;cursor:pointer}
.p2-ovboard:first-child{border-top:0}
.p2-ovboard:hover{background:#10233b}
.p2-ovboard b{font-size:12.5px;color:#e8f3ff;font-weight:600}
.p2-ovboard span{font-size:10.5px;color:#829dbf}
.p2-ovboard strong{grid-row:1 / span 2;grid-column:2;font-size:12px;color:#ffb36b;white-space:nowrap;font-variant-numeric:tabular-nums}
.p2-ovempty{font-size:11.5px;color:#7e98bc;line-height:1.7;margin:2px 0 0}
.p2-ov-boardsbtns{display:flex;flex-wrap:wrap;gap:4px}
.p2-ovsubjbar{display:flex;flex-wrap:wrap;gap:4px;margin:0 0 6px}
#p2-ov-boardsubj .p2-obtn{font-size:9.5px;padding:1px 7px}
.p2-ovrevfuture{font-size:10.5px;color:#8fb0d6;line-height:1.7;margin:6px 0 0;padding-top:5px;border-top:1px dashed #1a3152}
.p2-ovrevfuture .p2-ovfut{display:inline-block;margin:2px 4px 0 0;padding:1px 6px;border:1px solid #254268;border-radius:999px;background:#0b1a2f;color:#bcd4f0;font-size:10px}
.p2-ovrevfuture .p2-ovfut.is-hard{border-color:#8a6b3a;background:#2a2010;color:#ffe1ae}
.p2-ovrevfuture em{font-style:normal;color:#7fd7ee}
.p2-obtn{appearance:none;border:1px solid #223f64;background:#0b1a2f;color:#8fb0d6;border-radius:999px;padding:1px 8px;font:inherit;font-size:10px;cursor:pointer;white-space:nowrap}
.p2-obtn:hover{border-color:#3f6e9c;color:#d6e8fb}
.p2-obtn.is-on{background:#123e4f;border-color:#2c7a86;color:#e9fbff}
#p2-ov-boards.is-all{max-height:360px;overflow:auto;padding-right:4px}
.p2-ovboard.is-zero strong{color:#6e89ab}
.p2-hardtag{font-style:normal;color:#ffb36b;font-weight:600}
.p2-reviewbanner{margin:6px 0 8px;padding:7px 10px;border:1px solid #2c6f86;border-radius:10px;background:#0d2c3a;color:#c9f3ff;font-size:11.5px;line-height:1.55}
.p2-reviewbanner b{color:#7fd7ee}
.p2-reviewbanner span{color:#9cc5d8}
.p2-reviewbanner.is-ok{border-color:#2b7a5c;background:#0c2a22;color:#c4f3df}
.p2-reviewbanner.is-ok b{color:#7de3b6}
.p2-markrow .p2-markhard{border-color:#8a6b3a;background:#2a2010;color:#ffe1ae}
.p2-ovnote{font-size:10.5px;color:#7e98bc;line-height:1.6;margin:0 0 8px}
.p2-ovrev{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px dashed #1a3152}
.p2-ovrev:first-child{border-top:0}
.p2-ovrev div{min-width:0}
.p2-ovrev b{display:block;font-size:12.5px;color:#e8f3ff;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.p2-ovrev span{display:block;font-size:10px;color:#829dbf;margin-top:1px}
.p2-ovrev span em{font-style:normal;color:#7fd7ee}
.p2-ovrev button{appearance:none;flex:none;border:1px solid #2c6f86;background:#123e4f;color:#dff8ff;border-radius:999px;padding:3px 12px;font:inherit;font-size:11px;cursor:pointer}
.p2-ovrev button:hover{border-color:#5ad1e6;background:#165066}
.p2-ovrevmore{font-size:10px;color:#829dbf;margin:5px 0 0}
.p2-ovborrow{margin:0;padding:0;list-style:none}
.p2-ovborrow li{font-size:11.5px;color:#b7cdea;line-height:1.55;padding:5px 0;border-top:1px dashed #1a3152}
.p2-ovborrow li:first-child{border-top:0;padding-top:0}
.p2-ovborrow b{color:#e8f3ff;font-weight:600}
.p2-ovflow{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:12px 0 0;padding:9px 12px;border:1px solid #1b3557;border-radius:12px;background:#0a1526}
.p2-ovstep{font-size:11px;color:#d6e8fb;border:1px solid #294c77;background:#10233d;border-radius:8px;padding:2px 8px;white-space:nowrap}
.p2-ovflow i{font-style:normal;color:#5c7da6;font-size:11px}
.p2-ovflowtail{font-size:10px;color:#728cb0;margin-left:auto}
.p2-bchip{appearance:none;border:1px solid #8a6b3a;background:#2a2010;color:#ffe1ae;border-radius:999px;padding:2px 9px;font:inherit;font-size:11px;cursor:pointer;margin-left:2px}
.p2-bchip[hidden]{display:none}
.p2-talklink{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 10px;margin:8px 0 2px;padding:7px 10px;border:1px solid #1d3a60;border-radius:10px;background:#0b1a2f;font-size:11px;color:#9db8d9;line-height:1.5}
.p2-talklink code{color:#d4e5fa;font-family:Consolas,monospace;font-size:10.5px}
.p2-talklink b{color:#f0c37e}
.p2-linkbtn{appearance:none;border:1px solid #2c5a86;background:#0f2c45;color:#d8ecff;border-radius:999px;padding:3px 10px;font:inherit;font-size:11px;cursor:pointer;white-space:nowrap}
.p2-linkbtn:hover{border-color:#5ad1e6;color:#fff}
.p2-headmore{margin:8px 0 0;border:1px solid #1c3354;border-radius:10px;background:#0a1526;padding:6px 10px}
.p2-headmore summary{cursor:pointer;font-size:11.5px;color:#8fb0d6}
.p2-headmore .p2-lead{margin:8px 0 2px}
.p2-footmore{margin:6px 0}
.p2-footmore summary{cursor:pointer;font-size:11.5px;color:#8fb0d6}
@media (max-width:980px){.p2-hero{grid-template-columns:1fr}.p2-subject-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-face-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-mkpis{grid-template-columns:repeat(3,minmax(0,1fr))}.p2-mmeta,.p2-mcounts{display:none}.p2-ov-grid{grid-template-columns:1fr}.p2-zone-tabs{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:640px){.p2-subject-grid,.p2-face-grid,.p2-egrid,.p2-cgrid{grid-template-columns:1fr}.p2-src{text-align:left}.p2-modal{padding:8px}.p2-modal-dialog{padding:12px;max-height:94vh}.p2-talkbar{padding:12px}.p2-ov-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-zone-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}.p2-ovflowtail{margin-left:0;flex-basis:100%}}
`;
}
