/* ============================================================
 * 감사해U · 12월 이벤트 '대신 감사해U' 화면 (v4.1.0)
 *  - 이 파일은 서버가 오븐 값을 보내 줄 때(밀알복지재단 · 12/1 08:00 ~ 12/18)만 app.js 가 불러옴
 *    → 이벤트 대상이 아니거나 기간 밖이면 내려받지도 않음(평소 앱 무게 그대로)
 *  - 움직임은 transform·opacity 만, 몇 번 돌고 멈춤 · 창이 열려 있으면(body.modal-open) 멈춤
 * ============================================================ */
(function () {
  if (window.GU_OVEN) return;
  var h = React.createElement;
  var useState = React.useState, useEffect = React.useEffect, useRef = React.useRef, useMemo = React.useMemo;
  var CFG = (window.GU && GU.OVEN) || {};
  var POINTS = CFG.POINTS || { note: 1, diary: 1, msg: 2 };
  var MAXLEN = CFG.MSG_MAX || 300;
  var FALLBACK_GOAL = CFG.GOAL || 180;

  /* ---------- 스타일 (이 파일이 불릴 때만 들어감) ---------- */
  // 11-30 연말 감성 ②~⑥(지금 색감). 아이콘 = CSS 배경 SVG
  function svgUrl(inner) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' + inner + '</svg>') + '")'; }
  function starSvg(fill, stroke) { return '<path d="M12,2.8L14.6,8.9L21.2,9.4L16.2,13.7L17.8,20.2L12,16.6L6.2,20.2L7.8,13.7L2.8,9.4L9.4,8.9Z" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="1.2" stroke-linejoin="round"' : '') + '/>'; }
  var IC = {
    bread: svgUrl('<path d="M5.5,20V11.4C3,10.6 2.9,4.8 8.2,4.8H15.8C21.1,4.8 21,10.6 18.5,11.4V20Z" fill="#FBE3BE" stroke="#A8512F" stroke-width="1.7" stroke-linejoin="round"/><circle cx="9.6" cy="13.2" r="1.05" fill="#5A3A2A"/><circle cx="14.4" cy="13.2" r="1.05" fill="#5A3A2A"/><path d="M10.6,15.6Q12,16.8 13.4,15.6" fill="none" stroke="#5A3A2A" stroke-width="1.1" stroke-linecap="round"/>'),
    letter: svgUrl('<rect x="3" y="5.5" width="18" height="13.5" rx="3.2" fill="#fff" stroke="#3B5A8C" stroke-width="1.7"/><path d="M3.8,7L12,12.6L20.2,7" fill="none" stroke="#3B5A8C" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/><path d="M12,17.2C9.6,15.6 9.4,13.9 10.7,13.5C11.4,13.3 11.8,13.7 12,14.1C12.2,13.7 12.6,13.3 13.3,13.5C14.6,13.9 14.4,15.6 12,17.2Z" fill="#C46A40"/>'),
    diary: svgUrl('<rect x="5" y="3.5" width="14.5" height="17" rx="2.8" fill="#EEF3F9" stroke="#3B5A8C" stroke-width="1.7"/><path d="M8.6,3.8V20.2" stroke="#3B5A8C" stroke-width="1.5"/><path d="M15,3.6V9L16.4,7.8L17.8,9V3.6" fill="#E0A25E"/><path d="M11,12.5H16.5M11,15.5H15" stroke="#A9BCD6" stroke-width="1.4" stroke-linecap="round"/>'),
    heart: svgUrl('<path d="M12,20C5.5,15.6 3.6,11.7 4.4,8.8C5.2,5.9 9,5 12,8.3C15,5 18.8,5.9 19.6,8.8C20.4,11.7 18.5,15.6 12,20Z" fill="#C46A40" stroke="#F4B25E" stroke-width="1.4" stroke-linejoin="round"/><path d="M8,9.4Q8.6,8.1 10,8.2" fill="none" stroke="#fff" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>'),
    star: svgUrl(starSvg('#F4B25E', '#C47A35')),
    tick: svgUrl(starSvg('#DCE3EC')),
    tickOn: svgUrl(starSvg('#E0A25E'))
  };
  var EASE_POP = 'cubic-bezier(.34,1.56,.64,1)';
  var CSS = [
    '.ov-card{background:radial-gradient(270px 210px at 50% 400px,rgba(255,176,98,.28),rgba(255,176,98,0) 72%),linear-gradient(180deg,#EAF0F8 0px,#F7FAFD 190px,#FFF8F0 300px,#FFF6EC 520px,#FAFBFD 680px,#F3F7FB 100%);border:1px solid #DCE6F2;border-radius:24px;padding:20px 16px 18px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.7),0 1px 2px rgba(15,23,42,.03),0 8px 22px rgba(30,46,77,.08);overflow:hidden}',
    '.ov-head{text-align:center}',
    '.ov-kicker{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.04em;color:#3B5A8C;background:#EEF3F9;border:1px solid #DCE6F2;padding:4px 10px;border-radius:99px}',
    '.ov-wm{display:block;width:min(250px,76%);height:auto;margin:10px auto 6px}.ov-wm svg{display:block;width:100%;height:auto}',
    '.ov-sub{font-size:12.5px;color:#64748B;line-height:1.55;word-break:keep-all;text-wrap:pretty}',
    '.ov-sub b{color:#2A3F62}',
    '.ov-seg{display:flex;gap:4px;background:#EEF3F9;border:1px solid #DCE6F2;border-radius:16px;padding:4px;margin:16px 0 14px}',
    '.ov-seg button{flex:1;border:0;background:none;border-radius:12px;padding:8px 4px;font:inherit;font-size:13.5px;font-weight:800;color:#64748B;line-height:1.25;cursor:pointer;word-break:keep-all}',
    '.ov-seg button small{display:block;font-size:10.5px;font-weight:600;opacity:.85;white-space:nowrap;margin-top:2px}',
    '@media (max-width:350px){.ov-seg button{font-size:12px;padding:8px 2px}.ov-seg .ov-ti{display:none}.ov-kicker{font-size:10px;letter-spacing:0;padding:4px 8px;white-space:nowrap}}',
    '.ov-seg button.on{background:#fff;color:#22324F;box-shadow:0 1px 3px rgba(30,46,77,.14)}',
    '.ov-new{display:inline-block;font-size:9.5px;font-weight:800;color:#fff;background:#C47A35;border-radius:6px;padding:0 5px;margin-left:2px;vertical-align:1px}',
    '.ov-zone{position:relative;padding:4px 4px 0}',
    '.ov-hearth{display:block;width:100%;max-width:300px;margin:0 auto}.ov-hearth svg{display:block;width:100%;height:auto}',
    '.ov-smoke{animation:ovSm 3.2s ease-in-out 4;opacity:0;transform-box:fill-box;transform-origin:center}',
    '@keyframes ovSm{0%{opacity:0;transform:translateY(6px) scale(.8)}40%{opacity:.7}100%{opacity:0;transform:translateY(-14px) scale(1.15)}}',
    '.ov-flick{animation:ovFl 1.4s ease-in-out 8 alternate}',
    '@keyframes ovFl{0%{opacity:.7}100%{opacity:1}}',
    '.ov-win{position:relative;overflow:hidden;aspect-ratio:5/3;background:#2A1712;border:6px solid #B85F3A;border-radius:90px 90px 14px 14px;box-shadow:0 0 0 2px #8E4429}',
    '.ov-win svg{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '.ov-spk{position:absolute;inset:0;pointer-events:none}',
    '.ov-spk svg{position:absolute;width:17px;height:17px;animation:ovTw 1.6s ease-in-out 5}',
    '@keyframes ovTw{0%,100%{opacity:.25;transform:scale(.6) rotate(0)}50%{opacity:1;transform:scale(1) rotate(20deg)}}',
    '.ov-steam path{animation:ovSt 2.6s ease-in-out 4;opacity:0;transform-box:fill-box;transform-origin:center bottom}',
    '.ov-steam path:nth-child(2){animation-delay:.8s}.ov-steam path:nth-child(3){animation-delay:1.6s}',
    '@keyframes ovSt{0%{opacity:0;transform:translateY(8px) scaleY(.7)}40%{opacity:.75}100%{opacity:0;transform:translateY(-10px) scaleY(1.1)}}',
    '.ov-zz{animation:ovZz 2.4s ease-in-out 3}',
    '@keyframes ovZz{0%,100%{opacity:.3;transform:translateY(2px)}50%{opacity:.9;transform:translateY(-2px)}}',
    'body.modal-open .ov-spk svg,body.modal-open .ov-steam path,body.modal-open .ov-zz,body.modal-open .ov-smoke,body.modal-open .ov-flick{animation-play-state:paused}',
    '@media (prefers-reduced-motion:reduce){.ov-spk svg,.ov-steam path,.ov-zz,.ov-smoke,.ov-flick{animation:none}.ov-steam path{opacity:.6}}',
    '.ov-ding{margin:10px auto 0;max-width:310px;text-align:center;border-radius:16px;padding:10px 12px;background:linear-gradient(135deg,#FFF6E6,#FFEBCC);border:1px solid #F6D6A6;color:#8A4B12;font-weight:800;font-size:14.5px}',
    '.ov-st{text-align:center;margin-top:12px}',
    '.ov-st .a{font-size:11px;font-weight:800;color:#A0603A;letter-spacing:.06em}',
    '.ov-st .b{font-size:16px;font-weight:800;color:#5A3A2A;margin-top:2px;word-break:keep-all}',
    '.ov-dots{display:flex;justify-content:center;gap:6px;margin-top:7px}',
    '.ov-dots i{width:7px;height:7px;border-radius:50%;background:#EAD3BC}.ov-dots i.on{background:#E0A25E}.ov-dots i.now{background:#C47A35;transform:scale(1.35)}',
    '.ov-th{margin:16px 2px 0}.ov-th-row{display:flex;align-items:center}',
    '.ov-bulb{width:32px;height:32px;border-radius:50%;flex-shrink:0;position:relative;z-index:1;background:radial-gradient(circle at 38% 34%,#FFE3B8,#F4B25E 55%,#C47A35 100%);border:3px solid #fff;box-shadow:0 0 0 1.5px #DCE3EC}',
    '.ov-bulb.cold{background:radial-gradient(circle at 38% 34%,#F0DCC6,#D9A877 70%)}',
    '.ov-tube{flex:1;height:15px;margin-left:-8px;border-radius:0 99px 99px 0;background:#EEF2F7;box-shadow:inset 0 0 0 1.5px #DCE3EC;position:relative;overflow:hidden}',
    '.ov-fill{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:left;background:linear-gradient(90deg,#D9A877 0%,#C6B79E 40%,#F4B25E 75%,#C47A35 100%);border-radius:0 99px 99px 0;transition:transform .8s cubic-bezier(.22,.61,.36,1)}',
    '.ov-ticks{position:relative;height:28px;margin-left:24px}',
    '.ov-ticks span{position:absolute;top:4px;transform:translateX(-50%);font-size:10.5px;font-weight:700;color:#94A3B8;white-space:nowrap}',
    '.ov-ticks span:before{content:"";position:absolute;left:50%;top:-6px;width:1.5px;height:5px;background:#CBD5E1}',
    '.ov-ticks span.r{color:#C47A35}.ov-ticks span:first-child{transform:none}.ov-ticks span:first-child:before{left:0}',
    '.ov-ticks span:last-child{transform:translateX(-100%)}.ov-ticks span:last-child:before{left:auto;right:0}',
    '.ov-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:4px}',
    '.ov-stat{background:#FBEFE3;border:1px solid #F0DCC6;border-radius:15px;padding:9px 4px;text-align:center}',
    '.ov-stat .k{font-size:11px;font-weight:700;color:#64748B}',
    '.ov-stat .v{font-size:18px;font-weight:800;color:#5A3A2A;margin-top:1px;font-variant-numeric:tabular-nums}',
    '.ov-stat .v small{font-size:11px;font-weight:700;color:#64748B;margin-left:1px}.ov-stat.hot .v{color:#C47A35}',
    '.ov-ways{margin-top:16px;border-top:1px dashed #DCE3EC;padding-top:14px}',
    '.ov-ways h3{font-size:13px;font-weight:800;color:#22324F;margin:0 0 6px}',
    '.ov-way{display:flex;align-items:center;gap:10px;padding:8px 2px;width:100%;border:0;background:none;font:inherit;text-align:left}',
    '.ov-way+.ov-way{border-top:1px solid rgba(15,23,42,.06)}',
    '.ov-way .ic{width:32px;height:32px;border-radius:11px;background:#EEF3F9;display:grid;place-items:center;font-size:16px;flex-shrink:0}',
    '.ov-way .t{flex:1;font-size:13.5px;font-weight:700;color:#334155}.ov-way .t small{display:block;font-size:11.5px;color:#94A3B8;font-weight:500;margin-top:1px;word-break:keep-all;text-wrap:pretty}',
    '.ov-way .pt{font-size:13px;font-weight:800;color:#C47A35;background:#FFF4E5;border-radius:99px;padding:4px 10px;white-space:nowrap}',
    'button.ov-way{cursor:pointer}button.ov-way .t{color:#5A3A2A}',
    '.ov-note{font-size:11.5px;color:#94A3B8;text-align:center;margin-top:8px;word-break:keep-all;text-wrap:pretty}',
    '.ov-intro{background:linear-gradient(135deg,#F7FAFD,#EEF3F9);border:1px solid #E1E9F3;border-radius:18px;padding:13px 14px}',
    '.ov-intro h3{font-size:14.5px;font-weight:800;color:#22324F;margin:0;word-break:keep-all}',
    '.ov-intro p{font-size:12.5px;color:#64748B;line-height:1.6;margin:5px 0 0;word-break:keep-all;text-wrap:pretty}.ov-intro p b{color:#C47A35}',
    '.ov-ex{margin:12px 0 0;padding:0}.ov-ex h4{font-size:12px;font-weight:800;color:#3B5A8C;margin:0 0 2px}',
    '.ov-ex li{list-style:none;font-size:12.5px;color:#334155;line-height:1.55;background:#fff;border:1px solid rgba(15,23,42,.06);border-radius:12px;padding:7px 10px;margin-top:6px;word-break:keep-all;white-space:pre-line;text-wrap:pretty}',
    '.ov-ta{width:100%;min-height:104px;resize:vertical;border-radius:16px;padding:12px 13px;font:inherit;font-size:14.5px;line-height:1.6;background:#fff;border:1.5px solid rgba(15,23,42,.06);color:#0F172A;outline:none;margin-top:12px;box-sizing:border-box}',
    '.ov-ta:focus{border-color:#D9A877;background:#fff}.ov-ta::placeholder{color:#94A3B8;font-size:13.5px}',
    '.ov-meta{display:flex;align-items:center;justify-content:space-between;margin-top:8px;gap:8px}',
    '.ov-chk{display:flex;align-items:center;gap:7px;font-size:12.5px;color:#334155;cursor:pointer}.ov-chk input{width:16px;height:16px;accent-color:#6B4330;margin:0}',
    '.ov-cnt{font-size:12px;color:#94A3B8;font-variant-numeric:tabular-nums}.ov-cnt.w{color:#C47A35}',
    '.ov-send{width:100%;margin-top:11px;border:0;border-radius:16px;padding:14px;font:inherit;font-size:15px;font-weight:800;color:#fff;cursor:pointer;background:linear-gradient(135deg,#C46A40 0%,#A8512F 55%,#8E4429 100%);box-shadow:0 8px 18px rgba(142,68,41,.24)}',
    '.ov-send:disabled{opacity:.45;box-shadow:none;cursor:default}',
    '.ov-send .pt{display:inline-block;margin-left:6px;background:rgba(255,255,255,.18);border-radius:99px;padding:2px 8px;font-size:12px}',
    '.ov-err{font-size:12px;color:#B91C1C;text-align:center;margin-top:8px;word-break:keep-all}',
    '.ov-wall{margin-top:20px}.ov-wall-h{display:flex;align-items:baseline;justify-content:space-between;margin-bottom:6px}',
    '.ov-wall-h h3{font-size:14px;font-weight:800;color:#22324F;margin:0}.ov-wall-h h3 b{color:#C47A35}.ov-wall-h span{font-size:11.5px;color:#94A3B8}',
    '.ov-msg{position:relative;background:#fff;border:1px solid rgba(15,23,42,.06);border-radius:16px;padding:11px 13px 10px 38px;margin-top:8px}',
    '.ov-msg:before{content:"";position:absolute;left:12px;top:13px;width:17px;height:15px;background:no-repeat center/contain url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 36 32\'%3E%3Cpath d=\'M4,29V17C0,14 2,2 11,2C15,2 17,4 18,5C19,4 21,2 25,2C34,2 36,14 32,17V29Q32,31 30,31H6Q4,31 4,29Z\' fill=\'%23D08A35\'/%3E%3Cpath d=\'M8,27V16C6,14 7,6 11,6C14,6 16,8 18,10C20,8 22,6 25,6C29,6 30,14 28,16V27Z\' fill=\'%23FFF4E2\'/%3E%3C/svg%3E")}',
    '.ov-msg p{font-size:13.5px;line-height:1.6;color:#334155;word-break:keep-all;white-space:pre-wrap;margin:0;overflow-wrap:anywhere;text-wrap:pretty}',
    '.ov-msg .by{display:flex;justify-content:space-between;gap:6px;margin-top:5px;font-size:11.5px;color:#94A3B8}.ov-msg .by b{color:#8E4429;font-weight:700}',
    '.ov-msg.me{border-color:#F3D7B0;background:#FFFBF4}.ov-me{font-size:10px;font-weight:800;color:#C47A35;background:#FFF0DB;border-radius:6px;padding:1px 6px;margin-right:6px}',
    '.ov-more{width:100%;margin-top:10px;padding:10px;border:0;border-radius:12px;background:#EEF3F9;color:#2A3F62;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}',
    '.ov-more-row{display:flex;gap:6px}.ov-more-row .ov-more{flex:1}.ov-more-row .ov-less{flex:0 0 auto;width:auto;padding:10px 16px;background:#fff;border:1px solid #DCE6F2}',
    '.ov-empty{font-size:12.5px;color:#94A3B8;text-align:center;padding:14px 0}',
    '.ov-end{margin-top:14px;text-align:center;font-size:13px;color:#475569;line-height:1.65;background:#F5F8FC;border:1px solid #E1E9F3;border-radius:16px;padding:12px;word-break:keep-all;text-wrap:pretty}',
    '.ov-adm{margin-top:14px;padding:13px;border:1.5px dashed #C9D7E9;border-radius:18px;background:#F8FAFD}',
    '.ov-adm h4{font-size:13px;font-weight:800;color:#5A3A2A;margin:0}.ov-adm p{font-size:11.5px;color:#64748B;margin:3px 0 0;line-height:1.5}',
    '.ov-adm-b{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin-top:9px}',
    '.ov-adm-b button{border-radius:11px;padding:9px 2px;font:inherit;font-size:12px;font-weight:700;background:#fff;border:1px solid #DCE6F2;color:#2A3F62;cursor:pointer}',
    '.ov-mine{display:flex;flex-wrap:wrap;align-items:center;gap:12px;padding:13px 16px}',
    '.ov-mine .ov-sp{flex-basis:100%;margin-top:-4px;text-align:center;font-size:10px;font-weight:700;letter-spacing:.08em;color:#94A3B8}',
    '.ov-mine .l{flex:1;min-width:0}.ov-mine .k{font-size:11px;font-weight:800;color:#94A3B8;letter-spacing:.08em}',
    '.ov-mine .n{font-size:26px;font-weight:900;line-height:1.1;color:#22324F;font-variant-numeric:tabular-nums;letter-spacing:-.03em}.ov-mine .n small{font-size:14px;font-weight:800;color:#4A6EA6;margin-left:1px}',
    '.ov-mine .bar{position:relative;height:6px;border-radius:99px;background:#E4ECF5;margin-top:7px;overflow:hidden}',
    '.ov-mine .bar b{position:absolute;left:0;top:0;bottom:0;width:100%;transform-origin:left;border-radius:99px;background:linear-gradient(90deg,#7FA3D3,#3B5A8C)}',
    '.ov-mine .chip{flex-shrink:0;font-size:11.5px;font-weight:800;color:#2A3F62;background:#F1F5FA;border:1px solid #E4ECF5;border-radius:99px;padding:6px 10px;max-width:46%;text-align:center;word-break:keep-all}',
    '.ov-pop-bg{position:fixed;inset:0;z-index:96;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(15,23,42,.32)}',
    '.ov-pop{width:100%;max-width:340px;background:#fff;border-radius:28px;padding:22px 20px 18px;text-align:center;box-shadow:0 24px 60px rgba(15,23,42,.25);animation:ovPop .42s cubic-bezier(.34,1.56,.64,1)}',
    '@keyframes ovPop{0%{opacity:0;transform:scale(.88)}100%{opacity:1;transform:scale(1)}}',
    '.ov-pop .ov-win{max-width:200px;margin:0 auto;border-width:5px;border-radius:16px}',
    '.ov-pop h2{font-size:15px;font-weight:800;color:#5A3A2A;margin:12px 0 0;word-break:keep-all;text-wrap:balance}',
    '.ov-pop .big{font-size:30px;font-weight:900;color:#C47A35;margin-top:4px;letter-spacing:-.02em;font-variant-numeric:tabular-nums}',
    '.ov-pop .now{font-size:13px;font-weight:700;color:#8E4429;margin-top:2px;font-variant-numeric:tabular-nums}',
    '.ov-pop .my{margin-top:12px;padding-top:10px;border-top:1px solid rgba(15,23,42,.06);font-size:12px;color:#64748B;line-height:1.55;word-break:keep-all;text-wrap:pretty}',
    '.ov-pop .my b{color:#6B4330}',
    '.ov-pop .ms{margin-top:8px;font-size:12px;font-weight:700;color:#6B4330;background:#FBEFE3;border-radius:12px;padding:8px;word-break:keep-all}',
    '.ov-pop .ok{width:100%;margin-top:14px;border:0;border-radius:16px;padding:12px;font:inherit;font-size:14px;font-weight:800;color:#fff;cursor:pointer;background:linear-gradient(135deg,#C46A40,#8E4429)}',
    '.ov-ico{display:inline-block;width:1.15em;height:1.15em;vertical-align:-.22em;background:center/contain no-repeat}.ov-seg .ov-ico{margin-right:3px}.ov-way .ic .ov-ico{width:20px;height:20px;vertical-align:0}',
    '.i-bread{background-image:' + IC.bread + '}.i-letter{background-image:' + IC.letter + '}.i-diary{background-image:' + IC.diary + '}.i-heart{background-image:' + IC.heart + '}.i-star{background-image:' + IC.star + '}',
    '.ov-hearth{position:relative}.ov-xml{position:absolute;left:0;top:0;right:0;bottom:0;pointer-events:none}.ov-hearth .ov-tx{position:absolute;left:0;top:0;pointer-events:none}',
    '.ov-xm .bl{animation:ovBl 1.6s ease-in-out 3 alternate}.ov-xm .b2{animation-delay:.8s}@keyframes ovBl{from{opacity:.5}to{opacity:1}}',
    '.ov-seg button,.ov-send,.ov-more,button.ov-way,.ov-pop .ok{transition:transform .38s ' + EASE_POP + '}',
    '.ov-seg button:active,.ov-send:active:not(:disabled),.ov-more:active,button.ov-way:active,.ov-pop .ok:active{transform:scale(.95);transition-duration:.08s}',
    '.ov-dots i.now{animation:ovDot .6s ' + EASE_POP + ' 1}@keyframes ovDot{0%{transform:scale(.6)}60%{transform:scale(1.7)}100%{transform:scale(1.35)}}',
    '.ov-mp{position:relative}.ov-burst{position:absolute;z-index:2;pointer-events:none;width:18px;height:18px;margin:-9px 0 0 -9px;background:center/contain no-repeat;animation:ovFly .8s cubic-bezier(.2,.8,.3,1) 1 forwards}',
    '@keyframes ovFly{0%{transform:translate(0,0) scale(.4);opacity:0}15%{opacity:1}70%{opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(1) rotate(var(--r));opacity:0}}',
    '.ov-msg{border-radius:8px 16px 16px 8px;border-left:5px solid #E0A25E;padding-left:30px;box-shadow:0 2px 0 rgba(15,23,42,.04)}',
    '.ov-msg.tl{transform:rotate(-.6deg)}.ov-msg.tr{transform:rotate(.5deg)}',
    '.ov-msg:before{left:10px;top:14px;width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 0 2px #D9A877}',
    '.ov-msg:after{content:"";position:absolute;left:-13px;top:10px;width:20px;height:13px;border:1.6px solid;border-color:#D9A877 transparent transparent;border-radius:50%;transform:rotate(-20deg)}',
    '.ov-msg.me{border-left-color:#3B5A8C}.ov-me{display:inline-block;background:none;color:#2A3F62;border:1.5px solid #3B5A8C;border-radius:6px;padding:0 5px;transform:rotate(-5deg)}',
    '.ov-wall-h+.ov-msg{animation:ovDrop .5s ' + EASE_POP + ' 1}@keyframes ovDrop{0%{transform:translateY(-14px) rotate(-3deg);opacity:0}}',
    '.ov-th-row{position:relative}.ov-mk{position:absolute;left:24px;right:0;top:0;bottom:0;pointer-events:none;transition:transform .8s cubic-bezier(.22,.61,.36,1)}.ov-mk.z{display:none}',
    '.ov-mk:after{content:"";position:absolute;right:-13px;top:-7px;width:26px;height:26px;background:no-repeat center/contain ' + IC.bread + ';animation:ovHop .7s ' + EASE_POP + ' 2}@keyframes ovHop{0%,100%{transform:translateY(0)}45%{transform:translateY(-5px)}}',
    '.ov-ticks span:not(:first-child):not(:last-child):before{width:9px;height:9px;top:-11px;margin-left:-4.5px;background:no-repeat center/contain ' + IC.tick + '}.ov-ticks span.r:not(:first-child):not(:last-child):before{background-image:' + IC.tickOn + '}',
    'body.modal-open .ov-xm .bl,body.modal-open .ov-mk:after{animation-play-state:paused}',
    '@media (prefers-reduced-motion:reduce){.ov-xm .bl,.ov-dots i.now,.ov-mk:after,.ov-wall-h+.ov-msg{animation:none}.ov-seg button,.ov-send,.ov-more,button.ov-way,.ov-pop .ok,.ov-mk{transition:none}.ov-burst{display:none}}'
  ].join('\n');
  try { var st = document.createElement('style'); st.id = 'ov-css'; st.textContent = CSS; document.head.appendChild(st); } catch (e) {}

  /* ---------- 그림 ---------- */
  // 제목: 주아 윤곽선 '대신 감사해U' + '감'의 받침 ㅁ 자리에 식빵 조각 (생성기: 바탕화면 감사해U_12월_대신감사해U_시안\_생성기\wm.ps1)
  var WORDMARK = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -82 492.9 90" role="img" aria-label="대신 감사해U"><defs><linearGradient id="dg-ink" x1="0" y1="-80" x2="0" y2="5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#1C2B45"/><stop offset=".6" stop-color="#3D5A86"/><stop offset="1" stop-color="#5E7896"/></linearGradient><linearGradient id="dg-soft" x1="0" y1="-80" x2="0" y2="5" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#6E89AE"/><stop offset="1" stop-color="#9BB0CC"/></linearGradient><linearGradient id="dg-crust" x1="0" y1="-30" x2="0" y2="4" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#C47A35"/><stop offset="1" stop-color="#E0A25E"/></linearGradient></defs><path fill="url(#dg-soft)" d="M75,-72C75,-72 75,-71 75,-70 75,-70 75,-69 75,-68L75,-9C75,-8 75,-7 75,-6 75,-5 75,-4 75,-3 75,-2 74,-1 73,0 72,1 71,2 69,2 68,1 67,1 66,0 66,0 65,-1 65,-2 65,-3 64,-4 64,-6 64,-7 64,-8 64,-9L64,-34 57,-34 57,-9C57,-8 57,-7 57,-7 57,-6 57,-5 57,-4 57,-3 57,-3 56,-2 56,-2 56,-1 56,-1 55,0 54,1 53,1 52,2 51,2 50,1 49,1 48,0 48,0 47,-1 47,-2 46,-3 46,-4 46,-5 46,-6 46,-7 46,-8 46,-9 46,-9 46,-10 46,-10 46,-11 46,-11 46,-11L46,-66C46,-67 46,-67 46,-68 46,-68 46,-69 46,-69 46,-70 46,-70 46,-71 46,-72 46,-72 46,-73 47,-73 47,-74 47,-74 47,-74 48,-75 48,-75 48,-76 49,-76 49,-76 49,-76 50,-77 50,-77 51,-77 52,-77 53,-77 53,-77 53,-76 54,-76 54,-76 54,-76 54,-76 55,-75 55,-75 56,-74 56,-74 56,-73 56,-73 57,-72 57,-71 57,-71 57,-70 57,-69 57,-68L57,-46 64,-46 64,-69C64,-69 64,-70 64,-70 64,-71 64,-72 64,-72 65,-74 65,-74 66,-75 66,-76 67,-76 67,-76 68,-77 68,-77 69,-77 70,-77 70,-77 71,-77 72,-76 72,-76 73,-76 73,-75 74,-75 74,-74 74,-74 74,-73 75,-72z M38,-13C39,-13 39,-13 39,-12 40,-12 40,-12 40,-11 41,-11 41,-10 41,-9 42,-8 42,-8 41,-7 41,-7 41,-6 41,-6 41,-6 40,-5 40,-5 40,-5 40,-4 39,-4 39,-4 38,-4 38,-3 38,-3 37,-3 36,-3 36,-3 35,-3 35,-3 34,-3 34,-2 33,-2L19,-2C18,-2 17,-3 17,-3 16,-3 15,-3 15,-3 14,-3 13,-3 13,-3 12,-3 11,-3 11,-3 9,-4 8,-4 7,-5 7,-5 6,-6 6,-6 5,-7 5,-7 5,-8 4,-9 4,-10 4,-10 4,-11 4,-12 4,-12 4,-13 3,-13 3,-14L3,-62C3,-62 3,-63 3,-63 3,-64 3,-64 3,-65 3,-65 3,-66 3,-67 3,-67 3,-68 4,-68 4,-69 4,-70 4,-71 5,-72 5,-72 5,-72 6,-72 6,-73 6,-73 7,-73 8,-74 9,-74 10,-74 10,-74 10,-74 11,-74 11,-74 12,-74L30,-74C31,-74 31,-74 32,-74 32,-74 33,-74 33,-74 34,-74 35,-73 36,-73 37,-72 38,-71 38,-70 39,-70 39,-69 39,-69 39,-69 39,-68 39,-68 39,-67 39,-66 39,-66 39,-66 39,-65 38,-65 38,-64 37,-64 36,-63 35,-63 35,-63 34,-63 33,-63 32,-63 30,-63L20,-63C19,-63 18,-62 18,-62 17,-62 17,-62 17,-61 17,-61 16,-61 16,-60 16,-60 16,-60 16,-59L16,-56 16,-19C16,-18 16,-17 16,-17 16,-16 17,-16 17,-15 17,-15 18,-14 20,-14L23,-14C24,-14 25,-14 26,-14 26,-14 27,-14 28,-14L33,-14C33,-14 34,-14 34,-14 35,-14 35,-14 36,-14 36,-14 37,-14 38,-13z M146,-9C146,-9 146,-9 147,-9 147,-9 148,-8 148,-8 149,-8 149,-7 150,-7 150,-6 151,-6 151,-5 151,-3 151,-1 149,1 149,2 148,2 147,2 146,3 145,3 145,3L94,3C92,3 89,2 88,1 86,1 86,-1 86,-2L86,-16C86,-17 86,-18 86,-19 86,-20 86,-21 86,-22 86,-23 86,-24 88,-25 89,-26 90,-27 92,-27 92,-27 92,-27 93,-27 93,-27 94,-26 94,-26 95,-26 96,-26 96,-25 97,-24 97,-24 98,-23 98,-22 98,-21 98,-20 98,-19 98,-19 98,-18 98,-18 98,-17 98,-16 98,-15 98,-14 98,-13 98,-12 98,-12 98,-11 98,-10 98,-9 98,-9 98,-9 99,-9 100,-9 101,-9 102,-9 105,-9 107,-9 109,-9 111,-9 112,-9 113,-9 113,-9z M81,-32C80,-32 79,-33 79,-34 78,-36 78,-37 78,-38 79,-40 79,-41 80,-42 81,-43 82,-45 83,-46 84,-47 85,-48 86,-49 87,-50 88,-51 89,-53 90,-54 91,-56 92,-57 93,-58 94,-60 95,-61 96,-63 96,-64 96,-66 96,-66 96,-67 96,-67 96,-68 96,-68 96,-69 96,-70 97,-70 97,-71 97,-72 97,-72 97,-73 97,-74 98,-75 99,-75 100,-76 101,-76 103,-76 104,-76 105,-76 107,-76 108,-75 109,-74 109,-73 110,-72 110,-71 110,-69 110,-68 110,-66 110,-65 110,-64 111,-63 112,-62 112,-61 113,-60 114,-59 115,-57 116,-55 117,-53 119,-51 120,-49 121,-48 122,-46 123,-45 124,-43 125,-42 126,-40 126,-38 126,-37 126,-36 126,-35 125,-34 124,-33 123,-33 122,-32 121,-32 120,-32 118,-32 117,-33 116,-34 114,-37 112,-39 110,-42 108,-45 106,-48 103,-51 103,-51 103,-50 103,-50 102,-49 101,-48 100,-47 99,-46 98,-45 97,-44 96,-42 95,-41 94,-40 93,-39 93,-38 92,-37 91,-36 91,-36 91,-36 90,-35 89,-34 88,-33 87,-33 86,-32 85,-32 84,-32 84,-32 83,-32 82,-32 81,-32 81,-32z M149,-34C149,-34 149,-34 149,-33 149,-33 149,-32 149,-32 148,-31 148,-30 148,-30 147,-29 147,-29 146,-28 145,-28 144,-27 143,-27 142,-27 141,-28 140,-28 139,-29 139,-30 138,-31 138,-32 137,-33 137,-34 137,-35 137,-36 137,-38 137,-39 137,-40 137,-41 137,-43 137,-44 137,-45 137,-46 137,-48 137,-50 137,-52 137,-54 137,-56 137,-57 137,-59 137,-61 137,-63 137,-65 137,-66L137,-67C137,-68 137,-69 137,-70 137,-70 137,-71 137,-72 138,-73 138,-74 139,-75 140,-76 140,-76 141,-77 142,-77 143,-77 145,-77 147,-77 148,-76 149,-74 149,-73 149,-72 149,-71 149,-70 149,-69 149,-69z"/><path fill="url(#dg-ink)" d="M214,-76C214,-76 215,-76 215,-76 216,-76 217,-76 217,-75 218,-75 219,-75 220,-74 221,-74 221,-73 222,-72 223,-71 223,-70 223,-69 224,-68 224,-67 224,-66 224,-63 224,-60 224,-57 224,-54 224,-51 224,-48 224,-47 224,-46 224,-45 224,-44 224,-43 224,-42 224,-41 224,-40 224,-39 223,-38 223,-37 223,-37 222,-36 221,-35 221,-34 220,-34 219,-34 218,-33 217,-33 216,-33 215,-34 214,-34 213,-35 213,-36 212,-37 212,-38 212,-39 211,-40 211,-41 211,-42 211,-44 211,-45 211,-46 211,-48 211,-49 211,-50 211,-52 211,-53 211,-55 211,-57 211,-59 211,-60 211,-61 211,-62 210,-62 210,-62 209,-63 209,-63 209,-63 208,-63 207,-63 207,-63 206,-63 206,-63 205,-63 204,-63 204,-63 204,-63 204,-63 203,-63 203,-63 203,-63 203,-63 202,-63 202,-63 201,-63L197,-63C195,-63 193,-63 190,-63 188,-63 186,-63 183,-64 182,-64 181,-64 181,-65 181,-65 180,-66 180,-67 180,-68 180,-69 180,-69 180,-70 180,-71 180,-72 180,-73 181,-74 182,-75 183,-75 184,-75 185,-75 185,-75 186,-76 187,-76 188,-76 189,-76 190,-76 191,-76 192,-76 193,-76z M253,-68C253,-68 253,-68 253,-67 253,-66 253,-65 253,-64 253,-63 253,-62 253,-60 253,-59 253,-59 253,-58 253,-58 253,-58 254,-58 255,-58 256,-58 256,-58 257,-58 258,-58 259,-58 259,-58 260,-58 260,-58 262,-57 263,-57 263,-56 264,-56 264,-55 264,-55 264,-54 264,-53 264,-52 264,-51 264,-50 264,-50 263,-48 262,-48 260,-47 259,-47 257,-47 255,-47L253,-47 253,-39C253,-38 252,-38 252,-37 252,-36 252,-35 252,-35 251,-34 251,-33 250,-33 249,-32 248,-32 247,-32 245,-32 244,-32 244,-32 243,-33 242,-33 242,-34 242,-34 241,-35 241,-36 241,-36 241,-37 241,-37 241,-37 241,-38 241,-38L241,-70C241,-70 241,-70 241,-72 241,-73 241,-74 241,-75 242,-76 243,-77 246,-77 248,-77 250,-77 251,-76 251,-75 252,-75 252,-74 252,-74 252,-73 252,-72 253,-72 253,-71 253,-70 253,-70 253,-69 253,-68z M310,-13C310,-12 311,-12 311,-12 311,-11 311,-11 311,-10 311,-10 312,-9 312,-8 312,-7 311,-6 311,-5 310,-3 308,-2 307,-2L307,-2C305,-2 304,-2 303,-3 302,-4 302,-5 301,-6 300,-7 299,-8 298,-9 297,-11 296,-12 295,-12 295,-13 295,-13 295,-13 295,-13 295,-13 295,-14 293,-16 292,-18 291,-19 290,-20 290,-20 290,-20 290,-20 289,-20 289,-19 288,-19 288,-18 288,-18 288,-18 288,-18 287,-18 287,-17 287,-17 287,-17 286,-16 286,-16 286,-15 285,-14 285,-14 284,-13 284,-12 283,-11 283,-11 282,-10 281,-9 281,-9 281,-9 280,-8 280,-8 279,-7 278,-6 277,-4 276,-3 274,-3 273,-2 272,-2 272,-2 271,-2 269,-2 268,-2 267,-4 266,-5 265,-6 265,-8 265,-9 266,-10 266,-11 267,-12 267,-13 268,-14L268,-14C268,-15 268,-15 269,-15 269,-16 269,-16 269,-16 269,-16 269,-17 270,-17 270,-17 270,-17 270,-17 271,-18 271,-19 272,-20 272,-20 272,-20 272,-20 272,-21 272,-21 273,-21 273,-21 273,-21 273,-21L273,-22C273,-22 274,-22 274,-23 274,-23 274,-23 274,-24 275,-24 275,-25 276,-26 276,-26 276,-27 277,-27 277,-28 277,-29 278,-30 278,-30 279,-31 279,-32 280,-32 280,-33 280,-33 281,-34 281,-34 281,-35L282,-35C282,-36 283,-37 283,-37 283,-38 283,-39 283,-39 283,-40 283,-41 283,-42 283,-43 283,-45 283,-46L283,-64C283,-65 283,-66 283,-66 283,-67 284,-67 284,-68 284,-69 284,-69 284,-70 284,-71 284,-72 284,-72 285,-73 285,-74 286,-75 286,-75 286,-76 287,-76 288,-76 288,-76 289,-77L289,-77C290,-77 292,-77 293,-76 294,-76 294,-76 294,-76 295,-75 295,-75 295,-74 295,-74 296,-74 296,-73 296,-72 297,-70 297,-68 297,-67 297,-65 297,-63 297,-62 297,-60 298,-58 298,-57 298,-55 298,-53 298,-51 298,-50 298,-48 298,-47 298,-45 298,-43 298,-42 298,-40 298,-38 298,-37 298,-35 299,-34 300,-33 300,-32 301,-30 302,-29 302,-27 303,-26 304,-25 305,-23 306,-22 306,-21 306,-20 307,-20 307,-19 307,-19 308,-18 308,-18 308,-17 308,-17 308,-17 308,-16 309,-16 309,-16 309,-16 309,-15 309,-15 309,-14 310,-14L310,-13z M337,-46C337,-46 338,-46 338,-46 338,-46 338,-46 339,-46 339,-46 340,-46 340,-46 340,-46 341,-46 341,-46 342,-46 343,-46 343,-45 344,-45 345,-44 345,-44 345,-43 346,-42 346,-41 346,-40 346,-40 346,-39 346,-39 345,-39 345,-38 345,-37 345,-37 345,-36 345,-36 344,-35 344,-35 343,-34 342,-34 341,-34 340,-33 339,-33 337,-34 336,-34 334,-34 333,-34 333,-34 333,-33 333,-33L333,-33 333,-33 333,-33C333,-32 333,-31 333,-30 333,-29 333,-28 333,-27 333,-26 333,-24 333,-23 333,-22 333,-21 333,-20 333,-17 333,-14 333,-10L333,-9C333,-8 333,-7 333,-6 333,-5 333,-4 333,-3 333,-2 332,-1 332,0 332,1 331,2 331,2 330,3 329,4 327,4 327,4 327,4 327,4 326,3 324,3 323,2 322,1 322,0 321,-1 321,-2 320,-4 320,-5 320,-6 320,-8 320,-9L320,-68C320,-68 320,-68 320,-69 320,-70 320,-70 320,-71 320,-72 321,-73 321,-73 321,-74 322,-75 322,-76 323,-76 323,-76 324,-77 325,-77 326,-77 327,-77 328,-77 329,-76 330,-75 331,-74 332,-73 332,-72 332,-71 332,-70 332,-69 332,-69 332,-69 333,-68 333,-67 333,-66 333,-64 333,-63 333,-62 333,-61 333,-60 333,-59 333,-59 333,-58 333,-57 333,-57 333,-56 333,-56 333,-55 333,-55 333,-55 333,-54L333,-49C333,-48 333,-48 333,-48 333,-47 333,-47 333,-47 333,-47 334,-46 334,-46 335,-46 335,-46 335,-46 336,-46 336,-46 337,-46z M382,-69C383,-69 384,-69 385,-69 386,-68 387,-68 387,-66 388,-64 387,-63 387,-61 386,-61 386,-60 386,-60 385,-60 385,-60 385,-59 384,-59 384,-59 383,-59 383,-59 382,-59 382,-59 381,-59 380,-58 380,-58 380,-58 379,-59 378,-59L375,-59 356,-59C355,-59 354,-59 353,-59 352,-60 351,-60 351,-60 350,-61 350,-62 349,-62 349,-63 349,-64 349,-65 349,-66 349,-67 350,-68 351,-68 351,-69 352,-69 352,-69 353,-69 354,-69L355,-69 358,-69 361,-69C362,-69 362,-69 362,-70 362,-70 362,-70 362,-70 362,-70 362,-70 362,-71L362,-72C362,-72 362,-73 363,-74 363,-74 363,-74 363,-75 363,-75 364,-76 364,-76 365,-76 365,-77 366,-77 366,-77 367,-77 367,-77 368,-78 369,-78 369,-77 370,-77 370,-77 371,-77 371,-77 372,-76 372,-76 372,-75 373,-75 373,-74 373,-74 373,-74 373,-74 373,-73 373,-73 373,-73 373,-72 373,-72 373,-71 373,-71 373,-71 373,-70 373,-70 373,-70 373,-69L376,-69 378,-69 380,-69z M371,-55C373,-55 374,-54 375,-54 376,-54 377,-53 379,-52 379,-51 380,-50 381,-50 382,-48 383,-47 384,-46 384,-44 385,-41 386,-37 386,-36 386,-34 386,-33 386,-31 387,-29 387,-28 387,-26 386,-24 386,-23 386,-21 386,-20 386,-18 385,-17 385,-15 385,-14 384,-12 384,-11 383,-10 382,-9 382,-7 381,-6 380,-5 379,-5 378,-4 375,-3 373,-2 370,-2 368,-1 365,-2 362,-3 360,-4 357,-5 356,-8 355,-9 354,-11 353,-13 352,-15 351,-18 351,-20 351,-21 351,-22 351,-24 351,-25 351,-26 351,-27 351,-28 351,-29 351,-30 351,-31 351,-32 351,-34 351,-35 351,-36 351,-37 351,-38 352,-39 352,-40 353,-45 355,-49 359,-51 362,-54 366,-55 371,-55z M370,-13C372,-13 373,-13 373,-14 374,-15 374,-15 375,-16 375,-16 375,-17 375,-18 376,-18 376,-19 376,-20 376,-21 376,-21 377,-22 377,-23 377,-24 377,-24 377,-25 377,-26 377,-26L377,-30C377,-31 377,-32 377,-32 377,-33 376,-34 376,-34 376,-35 376,-36 376,-36 376,-37 376,-38 375,-38 375,-39 375,-39 374,-40 374,-40 374,-41 373,-41 373,-41 373,-42 372,-42 372,-42 371,-42 371,-42 370,-42 370,-42 369,-42 369,-42 368,-42 367,-42 367,-42 366,-42 366,-42 366,-41 365,-41 364,-41 364,-40 363,-39 363,-38 362,-35 361,-33 361,-30 361,-29 361,-27 361,-26 361,-24 362,-23 362,-21 362,-21 362,-20 362,-19 363,-18 363,-18 363,-17 363,-16 364,-16 364,-15 365,-14 365,-14 366,-13 366,-13 366,-13 366,-13 366,-13 366,-13 367,-13 367,-13 367,-13 367,-13 367,-13 368,-13 368,-13L369,-13z M421,-8C421,-7 421,-6 421,-5 421,-4 421,-3 421,-2 421,-1 420,0 419,1 418,2 417,3 416,3 415,3 414,3 413,2 412,1 411,0 411,-1 411,-2 410,-4 410,-5 410,-5 410,-6 410,-6 410,-7 410,-7 410,-8L410,-31 404,-31 404,-8C404,-7 404,-6 404,-5 404,-4 404,-3 404,-2 403,-2 403,-1 403,0 403,1 402,1 402,2 401,2 400,3 400,3 399,3 398,3 397,3 396,2 395,2 394,1 393,0 393,-2 393,-3 393,-4 393,-4 393,-5 393,-6 393,-7 393,-8L393,-65 393,-66 393,-67 393,-70C393,-71 393,-72 393,-73 394,-74 394,-75 395,-76 395,-76 396,-77 397,-77 398,-77 399,-77 399,-77 400,-77 400,-77 401,-76 401,-76 402,-75 402,-75 402,-74 402,-74 403,-73 403,-72 403,-72 403,-71 403,-70 403,-70 403,-69 403,-68 404,-67 404,-66 404,-65 404,-65 404,-64L404,-59 404,-43 410,-43 410,-66 410,-69C410,-70 410,-70 410,-71 410,-72 410,-72 410,-73 411,-74 411,-75 412,-76 413,-76 414,-77 415,-77 416,-77 416,-77 417,-77 418,-77 418,-76 418,-76 419,-76 419,-75 420,-75 420,-74 420,-73 420,-73 420,-72 421,-71 421,-71 421,-70 421,-69 421,-68 421,-68 421,-67 421,-66 421,-65 421,-65 421,-64 421,-63 421,-62 421,-62 421,-61 421,-61 421,-60z M485,-65C486,-62 486,-58 486,-54 486,-50 486,-46 486,-41 485,-37 485,-33 485,-29 484,-25 484,-22 483,-20 483,-18 482,-17 481,-16 481,-14 480,-13 479,-12 478,-10 477,-8 475,-7 474,-5 472,-4 470,-3 469,-2 467,-2 465,-1 463,0 460,0 458,0 455,0 452,0 448,-2 445,-3 442,-5 440,-7 438,-9 436,-11 435,-13 434,-16 433,-18 432,-20 431,-23 431,-25 431,-28 431,-30 431,-33 431,-36 431,-37 431,-39 431,-41 431,-43 430,-45 430,-47 430,-49 430,-51 430,-52 430,-54 431,-56 431,-57 431,-58 431,-59 431,-60 431,-61 431,-62 431,-63 431,-64 431,-65 431,-66 432,-67 432,-68 432,-69 433,-70 434,-70 435,-71 436,-71 437,-72 438,-72 440,-72 441,-71 442,-71 443,-70 444,-70 444,-69 445,-68 445,-68 445,-67 445,-67 445,-66 445,-65 445,-63 446,-61 446,-58 446,-55 446,-52 446,-50 446,-47 445,-45 445,-42 445,-40 445,-39 445,-38 445,-34 446,-30 446,-27 446,-24 447,-21 449,-19 450,-17 452,-16 453,-15 455,-14 457,-14 459,-14 460,-15 462,-15 464,-16 466,-17 467,-19 468,-21 468,-22 469,-22 469,-23 469,-24 469,-25 470,-26 470,-29 470,-31 470,-35 470,-38 471,-42 471,-45 471,-49 471,-52 471,-56 471,-59 471,-62 471,-65 471,-66 471,-67 472,-68 472,-69 473,-70 474,-70 475,-71 477,-71 478,-71 480,-71 481,-71 482,-70 483,-70 483,-69 484,-68 484,-67 485,-66 485,-65z"/><g transform="translate(180.2,0)"><path d="M8,0 L8,-13.5 C2.5,-17.5 5,-29.5 20,-29.5 C28,-29.5 34,-26.5 40,-23.2 C46,-26.5 52,-29.5 60,-29.5 C75,-29.5 77.5,-17.5 72,-13.5 L72,0 Q72,3.5 68.5,3.5 L11.5,3.5 Q8,3.5 8,0 Z" fill="url(#dg-crust)"/><path d="M13,-1.2 L13,-15.2 C9.8,-17.6 11.4,-24.6 20,-24.6 C27,-24.6 33,-22 40,-18.2 C47,-22 53,-24.6 60,-24.6 C68.6,-24.6 70.2,-17.6 67,-15.2 L67,-1.2 Z" fill="#FFF8EC"/><ellipse cx="31.5" cy="-10" rx="2.6" ry="3" fill="#3B2A20"/><ellipse cx="48.5" cy="-10" rx="2.6" ry="3" fill="#3B2A20"/><path d="M37,-6.2 Q40,-3.2 43,-6.2" fill="none" stroke="#3B2A20" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="25.5" cy="-5.5" rx="3.6" ry="2.2" fill="#F5BFA8" opacity=".75"/><ellipse cx="54.5" cy="-5.5" rx="3.6" ry="2.2" fill="#F5BFA8" opacity=".75"/></g></svg>';
  var LOAF = 'M50,90 L50,66 C43,55 51,36 74,36 C88,36 95,42 100,46 C105,42 112,36 126,36 C149,36 157,55 150,66 L150,90 Z';
  var ART = { 2: ['#FBF4E6', '#FFFBF3', 0.84, 0.30], 3: ['#F0C98A', '#FBEFD9', 0.94, 0.45], 4: ['#C27A39', '#E8B26E', 1.00, 0.60], 5: ['#D08A35', '#F6CB7C', 1.04, 0.78] };
  function face(stage, y) {
    var ink = '#3B2A20';
    if (stage === 1) return '<path d="M86,' + y + ' q4,3 8,0 M106,' + y + ' q4,3 8,0" stroke="' + ink + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
      '<text class="ov-zz" x="124" y="' + (y - 10) + '" font-size="11" font-weight="800" fill="#9BB0CC" font-family="sans-serif">z z</text>';
    var eyes = stage === 5
      ? '<path d="M85,' + (y + 1) + ' q4,-5 8,0 M107,' + (y + 1) + ' q4,-5 8,0" stroke="' + ink + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
      : '<ellipse cx="89" cy="' + y + '" rx="3" ry="3.6" fill="' + ink + '"/><ellipse cx="111" cy="' + y + '" rx="3" ry="3.6" fill="' + ink + '"/><circle cx="90" cy="' + (y - 1.3) + '" r="1" fill="#fff"/><circle cx="112" cy="' + (y - 1.3) + '" r="1" fill="#fff"/>';
    var mouth = stage === 5 ? '<path d="M94,' + (y + 6) + ' q6,7 12,0 z" fill="' + ink + '"/>' : '<path d="M96,' + (y + 6) + ' q4,4 8,0" stroke="' + ink + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    var blush = stage >= 3 ? '<ellipse cx="80" cy="' + (y + 6) + '" rx="5" ry="3" fill="#F2A58B" opacity=".55"/><ellipse cx="120" cy="' + (y + 6) + '" rx="5" ry="3" fill="#F2A58B" opacity=".55"/>' : '';
    return eyes + mouth + blush;
  }
  // id 접두어(p): 대시보드와 알림 창에 그림이 동시에 있어도 그라데이션 id 가 겹치지 않게
  // 🧱 v4.1.1 — 벽돌 화덕 안쪽(장작불 빛 · 나무 빵틀). scene = 단독 그림(알림 창), sceneInner = 화덕 그림 안에 끼우는 내용
  function scene(stage, p) { return '<svg viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + sceneInner(stage, p) + '</svg>'; }
  function sceneInner(stage, p) {
    var glow = stage === 1 ? 0.24 : Math.min(0.9, ART[stage][3] + 0.1);
    var s = '<defs>' +
      '<radialGradient id="' + p + 'g" cx=".5" cy=".75" r=".8"><stop offset="0" stop-color="#FF9A3C" stop-opacity="' + glow + '"/><stop offset="1" stop-color="#FF9A3C" stop-opacity="0"/></radialGradient>' +
      '<linearGradient id="' + p + 'p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C79B72"/><stop offset="1" stop-color="#7A5238"/></linearGradient>';
    if (stage >= 2) s += '<linearGradient id="' + p + 'l" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + ART[stage][0] + '"/><stop offset=".7" stop-color="' + ART[stage][1] + '"/></linearGradient>';
    s += '</defs><rect width="200" height="120" fill="#2A1712"/><rect width="200" height="120" fill="url(#' + p + 'g)"/>';
    if (stage >= 4) s += '<g class="ov-steam" stroke="#fff" stroke-width="2.6" fill="none" stroke-linecap="round"><path d="M78,32 c-6,-6 6,-9 0,-16"/><path d="M100,26 c-6,-6 6,-9 0,-16"/><path d="M122,32 c-6,-6 6,-9 0,-16"/></g>';
    if (stage === 1) {
      s += '<path d="M48,91 C48,79 62,73 100,73 C138,73 152,79 152,91 Z" fill="#FFFDF8" stroke="#E9DFCD" stroke-width="1.5"/>' + face(1, 83);
    } else {
      s += '<g transform="translate(100,90) scale(' + ART[stage][2] + ') translate(-100,-90)"><path d="' + LOAF + '" fill="url(#' + p + 'l)" stroke="' + (stage >= 4 ? '#A9662B' : '#E3D3B6') + '" stroke-width="1.5"/>';
      if (stage === 5) s += '<ellipse cx="70" cy="45" rx="11" ry="4" fill="#fff" opacity=".45" transform="rotate(-18 70 45)"/><ellipse cx="124" cy="43" rx="6" ry="2.5" fill="#fff" opacity=".35" transform="rotate(-10 124 43)"/>';
      s += face(stage, 66) + '</g>';
    }
    s += '<rect x="40" y="88" width="120" height="6" rx="3" fill="#D9B48A"/><path d="M44,94 L156,94 L150,112 L50,112 Z" fill="url(#' + p + 'p)"/><path d="M14,113 h172" stroke="#6B4A3A" stroke-width="2" opacity=".7"/>';
    return s;
  }
  // 🧱 v4.1.1 — 벽돌 화덕 전체 그림(2026-11-26 사용자 선택 B안). 굴뚝 연기·장작불은 몇 번만 움직이고 멈춤
  // ② 화덕 소품: 같은 색은 path 하나로(요소 16개), 모듈이 뜰 때 한 번만 만듦
  function xmDeco() {
    function f(v) { return +v.toFixed(1); }
    function o(x, y, r) { return 'M' + f(x - r) + ',' + f(y) + 'a' + r + ',' + r + ' 0 1,0 ' + 2 * r + ',0a' + r + ',' + r + ' 0 1,0 ' + -2 * r + ',0'; }
    function P(d, a) { return '<path d="' + d + '" ' + a + '/>'; }
    var k, q, x, y, s, lf = ['', '', ''], hl = '', b = ['', ''], e1 = '', e2 = '', B = 'fill="#F4B25E" stroke="#C47A35" stroke-width=".8"';
    for (k = 0; k < 23; k++) { q = k / 22; s = k % 2 ? 1 : -1; lf[k % 3] += 'M' + f(42 + 208 * q) + ',' + f(84 + 44 * q * (1 - q) - 3.2 * s) + 'a5.2,2.5 ' + 38 * s + ' 1,0 8.2,' + 6.4 * s + 'a5.2,2.5 ' + 38 * s + ' 1,0 -8.2,' + -6.4 * s; }
    [.12, .31, .5, .69, .88].forEach(function (q, i) { x = 46 + 208 * q; y = 89 + 44 * q * (1 - q); hl += o(x, y, 6.5); b[i % 2] += o(x, y, 3.4); });
    [.22, .41, .59, .78].forEach(function (q) { x = 46 + 208 * q; y = 83 + 44 * q * (1 - q); e1 += o(x - 2, y, 1.9); e2 += o(x + 1.6, y + 1.2, 1.9); });
    return '<g class="ov-xm">' + P('M46,84Q150,106 254,84', 'fill="none" stroke="#4B6658" stroke-width="2.2" stroke-linecap="round"') +
      P(lf[0], 'fill="#4B6658"') + P(lf[1], 'fill="#6F8C79"') + P(lf[2], 'fill="#5E7B6A"') +
      P(hl, 'fill="#FFD98A" opacity=".28"') + P(b[0], 'class="bl" ' + B) + P(b[1], 'class="bl b2" ' + B) +
      '<circle cx="211" cy="24" r="7.2" fill="none" stroke="#4B6658" stroke-width="4.2"/><circle cx="211" cy="24" r="7.2" fill="none" stroke="#7E9B88" stroke-width="1.4" stroke-dasharray="2 3"/>' +
      P(e1 + o(206, 19.5, 1.3) + o(216.5, 21, 1.3) + 'M211,31L205,27.6L205.4,33.4ZM211,31L217,27.6L216.6,33.4Z', 'fill="#C46A40"') + P(e2 + o(211, 31, 1.7), 'fill="#B85F3A"') +
      P('M211,31L208.4,37M211,31L213.6,37', 'stroke="#B85F3A" stroke-width="1.6" stroke-linecap="round"') +
      P('M150,-5L152.2,.1L157.6,.5L153.5,4L154.8,9.3L150,6.4L145.2,9.3L146.5,4L142.4,.5L147.8,.1Z', 'fill="#F4B25E" stroke="#C47A35" stroke-width=".9" stroke-linejoin="round"') + '</g>';
  }
  // 11-30 온도 숫자는 화덕 그림 밖(Hearth 의 작은 SVG 층)으로 — 화덕은 빵 단계가 바뀔 때만 다시 그림(연기·불빛도 그때만 처음부터)
  function hearth(stage, p) {
    return '<svg viewBox="0 -16 300 268" aria-hidden="true" font-family="Pretendard,system-ui,sans-serif"><defs>' +
      '<pattern id="' + p + 'br" width="28" height="16" patternUnits="userSpaceOnUse"><rect width="28" height="16" fill="#B85F3A"/><path d="M0,0.8 H28 M0,8.8 H28 M14,0.8 V8.8 M0,8.8 V16 M28,8.8 V16" stroke="#E9C7A4" stroke-width="1.6" opacity=".75"/><rect x="2" y="2.5" width="10" height="5" fill="#C9714A" opacity=".5"/><rect x="16" y="10.5" width="10" height="4.5" fill="#A8512F" opacity=".5"/></pattern>' +
      '<radialGradient id="' + p + 'f" cx=".5" cy=".85" r=".7"><stop offset="0" stop-color="#FFB347" stop-opacity=".85"/><stop offset=".6" stop-color="#E8642B" stop-opacity=".3"/><stop offset="1" stop-color="#E8642B" stop-opacity="0"/></radialGradient>' +
      '<clipPath id="' + p + 'c"><path d="M74,214 L74,156 Q74,104 150,104 Q226,104 226,156 L226,214 Z"/></clipPath></defs>' +
      '<rect x="196" y="10" width="30" height="40" fill="url(#' + p + 'br)" stroke="#8E4429" stroke-width="2"/><rect x="190" y="6" width="42" height="9" rx="2" fill="#7E3B24"/><path d="M187,8 Q186,0 196,0 H226 Q236,0 235,8 Q231,13 226,9 Q220,14 214,9 Q207,14 201,9 Q193,13 187,8Z" fill="#FFFFFF" stroke="#D3DEEC" stroke-width="1.2"/>' +
      '<g fill="#EDE6DE"><circle class="ov-smoke" cx="212" cy="-2" r="7"/><circle class="ov-smoke" style="animation-delay:1.3s" cx="221" cy="-9" r="5"/></g>' +
      '<path d="M26,236 L26,128 Q26,34 150,34 Q274,34 274,128 L274,236 Z" fill="url(#' + p + 'br)" stroke="#8E4429" stroke-width="3"/>' +
      '<path d="M38,76 Q33,26 150,26 Q267,26 262,76 Q256,85 249,76 Q243,64 231,63 Q223,72 214,61 Q201,48 187,52 Q176,60 167,49 Q150,42 133,49 Q124,60 113,52 Q99,48 86,61 Q77,72 69,63 Q57,64 51,76 Q44,85 38,76Z" fill="#FFFFFF" stroke="#D3DEEC" stroke-width="1.4"/><g fill="#FFFFFF" stroke="#D3DEEC" stroke-width="1"><ellipse cx="44" cy="92" rx="3" ry="4"/><ellipse cx="256" cy="90" rx="2.6" ry="3.6"/></g><path d="M62,222 L62,152 Q62,92 150,92 Q238,92 238,152 L238,222 Z" fill="#E7C9A5" stroke="#8E4429" stroke-width="2"/>' +
      '<path d="M74,214 L74,156 Q74,104 150,104 Q226,104 226,156 L226,214 Z" fill="#2A1712"/>' +
      '<g clip-path="url(#' + p + 'c)"><svg x="66" y="110" width="168" height="104" viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice">' + sceneInner(stage, p + 's') + '</svg>' +
      '<rect class="ov-flick" x="74" y="150" width="152" height="70" fill="url(#' + p + 'f)"/></g>' +
      '<rect x="16" y="230" width="268" height="16" rx="6" fill="#CDB394" stroke="#9C7F60" stroke-width="2"/>' +
      '<line x1="118" y1="18" x2="128" y2="6" stroke="#C9A06A" stroke-width="1.6"/><line x1="182" y1="18" x2="172" y2="6" stroke="#C9A06A" stroke-width="1.6"/><circle cx="150" cy="4" r="2.4" fill="#C9A06A"/>' +
      '<rect x="100" y="16" width="100" height="30" rx="8" fill="#5A3A2A" stroke="#C9A06A" stroke-width="2"/>' +
      '<g transform="translate(234 214)"><rect x="0" y="0" width="34" height="9" rx="4.5" fill="#8B5A3C"/><rect x="5" y="-8" width="30" height="9" rx="4.5" fill="#A06B47"/><circle cx="34" cy="4.5" r="4.5" fill="#D9B48A"/></g>' +
      '</svg>';
  }
  var SPARK = '<path d="M10,0 C11,7 13,9 20,10 C13,11 11,13 10,20 C9,13 7,11 0,10 C7,9 9,7 10,0Z" fill="#F4B25E"/>';
  var SPARK_AT = [[5, 16], [88, 10], [93, 44], [2, 54], [50, 1], [80, 66]];

  /* ---------- 계산 ---------- */
  var STAGES = [
    { from: 0, a: '1단계 · 반죽', b: '오븐 예열 중' },
    { from: 25, a: '2단계 · 발효', b: '반죽이 동글동글 부풀고 있어요' },
    { from: 50, a: '3단계 · 굽는 중', b: '겉면이 노릇노릇 구워지기 시작했어요' },
    { from: 75, a: '4단계 · 거의 다', b: '고소한 냄새가 솔솔, 김이 모락모락!' },
    { from: 100, a: '5단계 · 완성', b: '띵! 맛있는 빵이 완성됐어요!' }
  ];
  // ③ 한마디 보내기를 누르면 하트·별 5개가 톡 — 0.8초 뒤 스스로 지움(움직임 줄이기 설정이면 안 함)
  function burst(btn) {
    try {
      if (!btn || !btn.parentNode || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      var host = btn.parentNode, r = btn.getBoundingClientRect(), hr = host.getBoundingClientRect();
      var cx = r.left - hr.left + r.width / 2, cy = r.top - hr.top + 8;
      ['heart', 'star', 'heart', 'star', 'heart'].forEach(function (n, i) {
        var a = (-150 + i * 30) * Math.PI / 180, d = 46 + (i % 2) * 14, s = document.createElement('i');
        s.className = 'ov-burst i-' + n; s.style.left = cx + 'px'; s.style.top = cy + 'px';
        s.style.setProperty('--dx', Math.round(Math.cos(a) * d * 1.6) + 'px'); s.style.setProperty('--dy', Math.round(Math.sin(a) * d) + 'px'); s.style.setProperty('--r', ((i - 2) * 14) + 'deg');
        host.appendChild(s); setTimeout(function () { if (s.parentNode) s.parentNode.removeChild(s); }, 900);
      });
    } catch (e) {}
  }
  function ico(n) { return h('i', { className: 'ov-ico i-' + n, 'aria-hidden': 'true' }); }
  function goalOf(o) { return (o && o.g) || FALLBACK_GOAL; }
  function pctOf(t, g) { return g > 0 ? (t / g) * 100 : 0; }
  function stageOf(t, g) { var p = pctOf(t, g), s = 1; for (var i = 0; i < STAGES.length; i++) if (p >= STAGES[i].from) s = i + 1; return s; }

  function Scene(props) {
    var html = useMemo(function () { return scene(props.stage, props.idp); }, [props.stage, props.idp]);
    return h('div', { className: 'ov-win', dangerouslySetInnerHTML: { __html: html } });
  }
  // 🧱 대시보드 벽돌 화덕 — 단계·온도가 바뀔 때만 그림 문자열을 다시 만듦(폴링 때 같은 값이면 DOM 변화 0)
  var XML = '<svg viewBox="0 -16 300 268" aria-hidden="true">' + xmDeco() + '</svg>';
  function Hearth(props) {
    var html = useMemo(function () { return hearth(props.stage, 'ovh'); }, [props.stage]);
    return h('div', { className: 'ov-hearth' }, h('div', { dangerouslySetInnerHTML: { __html: html } }), h('div', { className: 'ov-xml', dangerouslySetInnerHTML: { __html: XML } }),
      h('svg', { className: 'ov-tx', viewBox: '0 -16 300 268', 'aria-hidden': 'true', fontFamily: 'Pretendard,system-ui,sans-serif' },
        h('text', { x: 150, y: 37, textAnchor: 'middle', fontSize: 16, fontWeight: 800, fill: '#FFE1A8' }, props.t + '°C', h('tspan', { fontSize: 10, fontWeight: 700, fill: '#D9B48A' }, ' / ' + props.g))));
  }

  /* ---------- 알림 창 (쪽지·일기·한마디 공용) — 식빵 온도가 주인공, 내 온도는 아래 작게 ---------- */
  var KIND_TITLE = { note: '감사 쪽지를 전했어요', diary: '감사일기를 남겼어요', msg: '밀알그린보호작업장에 한마디를 전했어요' };
  function myLine(kind, my) {
    if (!my) return null;
    var cur = typeof my.newTemp === 'number' ? my.newTemp : my.oldTemp;
    if (kind === 'msg') return h('span', null, '내 마음의 온도 ', h('b', null, (cur || 0).toFixed(1) + '°C'), ' · 한마디는 식빵 온도만 올려요');
    if (my.rose) return h('span', null, '내 마음의 온도 ', (my.oldTemp || 0).toFixed(1), '°C → ', h('b', null, (my.newTemp || 0).toFixed(1) + '°C'), ' (+' + ((my.newTemp || 0) - (my.oldTemp || 0)).toFixed(1) + ')');
    var why = my.reason === 'temp_maxed' ? '이미 100°C예요'
      : my.reason === 'duplicate_recipient' ? '오늘 이미 이분께 전해서 그대로예요'
      : my.reason === 'diary_daily_done' ? '일기 온도는 하루 1도까지라 그대로예요'
      : '오늘 3°C를 다 채워서 그대로예요';
    return h('span', null, '내 마음의 온도 ', h('b', null, (cur || 0).toFixed(1) + '°C'), ' · ', why);
  }
  function OvenSuccess(props) {
    var o = props.oven || {}, g = goalOf(o), d = o.d || 0, after = o.t || 0, before = Math.max(0, after - d);
    var st = stageOf(after, g), reached = before < g && after >= g;
    var _n = useState(before), num = _n[0], setNum = _n[1];
    var _c = useState(false), canClose = _c[0], setCanClose = _c[1];
    useEffect(function () {
      // 🔍 v4.1.1 — 앱의 창 열림 카운터(lockBodyScroll)를 같이 씀 → 다른 창과 겹쳐 열고 닫혀도 배경 스크롤·눈 멈춤이 어긋나지 않음
      var unlock = (typeof lockBodyScroll === 'function') ? lockBodyScroll() : null;
      var raf, t0, tid = setTimeout(function () {
        var run = function (ts) { if (!t0) t0 = ts; var k = Math.min((ts - t0) / 700, 1); setNum(Math.round(before + (after - before) * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(run); };
        raf = requestAnimationFrame(run);
      }, 250);
      var tc = setTimeout(function () { setCanClose(true); }, 900);
      var ta = props.autoMs ? setTimeout(function () { if (props.onDone) props.onDone(); }, props.autoMs) : null;
      return function () { clearTimeout(tid); clearTimeout(tc); if (ta) clearTimeout(ta); if (raf) cancelAnimationFrame(raf); if (unlock) unlock(); };
      // eslint-disable-next-line
    }, []);
    var my = props.my, ms = my && my.milestone > 0 ? my.milestone : 0;
    var gift = (window.GUD && GUD.rewards && GUD.rewards[String(ms)]) || '선물';
    var isMiral = window.GUD && GU.FACILITIES && GUD.fac === GU.FACILITIES[0];
    // 🔍 v4.1.1 — body 에 바로 띄움(portal): 카드의 slideUp(transform)·overflow 안에 갇혀 잘리거나 화면 밖에 뜨지 않게
    return ReactDOM.createPortal(h('div', { className: 'ov-pop-bg', role: 'dialog', 'aria-live': 'polite' },
      h('div', { className: 'ov-pop' },
        h(Scene, { stage: st, idp: 'ovp' }),
        h('h2', null, KIND_TITLE[props.kind] || '마음을 전했어요'),
        h('div', { className: 'big' }, '식빵 오븐 +' + d + '°C'),
        h('div', { className: 'now' }, '지금 ' + num + '°C / ' + g + '°C · ' + Math.floor(pctOf(num, g)) + '%'),
        reached && h('div', { className: 'ov-ding', style: { marginTop: 10 } }, '띵! 맛있는 빵이 완성됐어요! ', ico('bread')),
        h('div', { className: 'my' }, myLine(props.kind, my)),
        // 🔍 v4.1.1 — 개인 마일스톤(60/80/100) 축하는 기존 쪽지 성공 창과 같은 문구로(보상 안내 그대로)
        ms > 0 && h('div', { className: 'ms' }, '🎉 축하합니다! ' + ms + '°C가 달성되었습니다', h('br'),
          '따뜻한 밀알인을 응원하기 위해 ' + (isMiral ? '디아코니아 연구소에서 준비한 \'' : '준비된 \'') + gift + '\'이(가) 지급될 예정입니다 (1주 내 지급) 🎉'),
        canClose && h('button', { type: 'button', className: 'ok', onClick: function () { if (props.onDone) props.onDone(); } }, '확인'))), document.body);
  }

  /* ---------- 나의 마음의 온도 (이벤트 동안 작게) ---------- */
  function MyTempMini(props) {
    var t = typeof props.temp === 'number' ? props.temp : 36.5;
    var ri = typeof rewardInfo === 'function' ? rewardInfo(t) : { text: '' };
    var k = Math.max(0, Math.min(1, (t - 36.5) / (100 - 36.5)));
    return h('div', { className: 'card ov-mine mb-3' },
      h('div', { className: 'l' },
        h('div', { className: 'k' }, '나의 마음의 온도'),
        h('div', { className: 'n' }, t.toFixed(1), h('small', null, '°C')),
        h('div', { className: 'bar' }, h('b', { style: { transform: 'scaleX(' + k + ')' } }))),
      h('div', { className: 'chip' }, ri.text),
      // 🔍 v4.1.1 — 큰 온도 카드에 있던 후원 표기를 이벤트 동안에도 유지
      window.GUD && GU.FACILITIES && GUD.fac === GU.FACILITIES[0] && h('div', { className: 'ov-sp' }, 'Supported by 밀알디아코니아연구소'));
  }

  /* ---------- 한마디 목록 (이 기기 메모리에만, 탭을 열 때 1회 요청) ---------- */
  var SHOW_FIRST = 3, SHOW_STEP = 10;
  var LIST = { items: [], total: 0, more: 0, at: 0, uid: 0 };
  function listFresh() { return LIST.uid === (GU.session && GU.session.uid) && Date.now() - LIST.at < 120000; }
  function rid() { return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10); }

  /* ---------- 관리자: 복사 · 엑셀(CSV) · 카드 인쇄 ---------- */
  /* 🔍 줄 끝 짧은 조각(이모지·1~3글자)이 혼자 다음 줄로 떨어지지 않게 앞 단어와 붙임(화면 표시용, 저장 글은 그대로) */
  function glue(s) { return String(s == null ? '' : s).split('\n').map(function (l) { var m = /^(.*\S)[ \t]+(\S+)[ \t]*$/.exec(l); return (m && Array.from(m[2]).length <= 3) ? m[1] + ' ' + m[2] : l; }).join('\n'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  async function adminFetch() {
    var r = await GU.authApi('adminOvenMsgs');
    if (!(r && r.ok)) { alert((r && r.error) || '불러오지 못했어요. 잠시 후 다시 시도해 주세요.'); return null; }
    return r;
  }
  async function admCopy() {
    var r = await adminFetch(); if (!r) return;
    var txt = r.items.map(function (m) { return m.no + '. ' + m.text + '\n   - ' + m.by + ' (' + m.at + ')'; }).join('\n\n');
    try { await navigator.clipboard.writeText(txt); alert('한마디 ' + r.total + '개를 복사했어요.'); }
    catch (e) { var t = document.createElement('textarea'); t.value = txt; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); alert('한마디 ' + r.total + '개를 복사했어요.'); } catch (e2) {} t.remove(); }
  }
  async function admCsv() {
    var r = await adminFetch(); if (!r) return;
    // 🔍 v4.1.1 — CSV 수식 주입 방지: = + - @ 탭 줄바꿈으로 시작하는 칸은 앞에 ' 를 붙여 엑셀이 글자로만 읽게
    var q = function (s) { s = String(s == null ? '' : s); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g, '""') + '"'; };
    var rows = [['번호', '일시', '카드에 적을 이름', '한마디', '부서', '이름', '직급']].concat(r.items.map(function (m) { return [m.no, m.at, m.by, m.text, m.dept, m.name, m.rank]; }));
    var csv = '﻿' + rows.map(function (x) { return x.map(q).join(','); }).join('\r\n');
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    a.download = '대신감사해U_한마디_' + r.total + '개.csv';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  async function admPrint() {
    var r = await adminFetch(); if (!r) return;
    var cards = r.items.map(function (m) { return '<div class="c"><div class="t">대신 감사해U</div><p>' + esc(glue(m.text)) + '</p><div class="b">' + esc(m.by) + '</div></div>'; }).join('');
    var doc = '<!doctype html><html><head><meta charset="utf-8"><title>대신 감사해U 한마디 카드</title><style>body{font-family:sans-serif;margin:0}.g{display:grid;grid-template-columns:1fr 1fr;gap:8mm;padding:8mm}.c{border:1px dashed #999;border-radius:4mm;padding:6mm;break-inside:avoid;min-height:42mm;display:flex;flex-direction:column;justify-content:space-between}.t{font-size:10pt;color:#8A4B12;font-weight:800}p{font-size:11.5pt;line-height:1.6;margin:3mm 0;white-space:pre-wrap;word-break:keep-all;overflow-wrap:anywhere;text-wrap:pretty}.b{font-size:9.5pt;color:#555;text-align:right}</style></head><body><div class="g">' + cards + '</div></body></html>';
    var f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(f);
    f.contentWindow.document.open(); f.contentWindow.document.write(doc); f.contentWindow.document.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) {} setTimeout(function () { f.remove(); }, 60000); }, 300);
  }

  /* ---------- 대시보드 오븐 카드 (탭 2개) ---------- */
  function OvenCard(props) {
    var o = props.oven || {}, g = goalOf(o), t = o.t || 0, on = o.ph === 'on';
    var p = pctOf(t, g), st = stageOf(t, g), full = p >= 100, info = STAGES[st - 1];
    var _tab = useState('oven'), tab = _tab[0], setTab = _tab[1];
    if (!on && tab !== 'oven') tab = 'oven';
    var ex = CFG.EXAMPLES || [];
    var ph = useMemo(function () { return ex.length ? ex[Math.floor(Math.random() * ex.length)] : ''; }, []);
    // 한마디 쓰기·목록 상태
    var _txt = useState(''), txt = _txt[0], setTxt = _txt[1];
    var _nm = useState(true), named = _nm[0], setNamed = _nm[1];
    var _snd = useState(false), sending = _snd[0], setSending = _snd[1];
    var _err = useState(''), err = _err[0], setErr = _err[1];
    // 🔍 v4.1.1 — 같은 기기에서 계정이 바뀌면 앞사람 목록('내 한마디' 표시 포함)을 잠깐이라도 보이지 않게
    var _l = useState(LIST.uid === (GU.session && GU.session.uid) ? LIST : { items: [], total: 0, more: 0, at: 0, uid: 0 }), list = _l[0], setList = _l[1];
    var _ld = useState(false), loading = _ld[0], setLoading = _ld[1];
    // 🔍 모인 한마디: 처음엔 최신 SHOW_FIRST 개만, '더 보기'마다 SHOW_STEP 개씩 펼침(서버는 30개씩 그대로, 모자랄 때만 다음 묶음 요청)
    var _sh = useState(SHOW_FIRST), shown = _sh[0], setShown = _sh[1];
    var wallRef = useRef(null);
    function showMore() {
      var next = shown + SHOW_STEP;
      if (list.items.length < next && list.more > 0 && !loading) load(list.more);
      setShown(next);
    }
    function showLess() {
      setShown(SHOW_FIRST);
      var el = wallRef.current; if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    var _pop = useState(null), pop = _pop[0], setPop = _pop[1];
    var ridRef = useRef(null), sendingRef = useRef(false), aliveRef = useRef(true), sendBtnRef = useRef(null);
    useEffect(function () { aliveRef.current = true; return function () { aliveRef.current = false; }; }, []);
    function load(before) {
      setLoading(true);
      return GU.authApi('ovenMsgs', before ? { before: before } : {}).then(function (r) {
        if (!aliveRef.current) return;
        setLoading(false);
        if (!(r && r.ok)) { if (!before) setErr((r && r.error) || '목록을 불러오지 못했어요.'); return; }
        var items = before ? LIST.items.concat(r.items) : r.items;
        LIST = { items: items, total: r.total, more: r.more, at: Date.now(), uid: GU.session && GU.session.uid };
        setList(LIST);
        if (r.oven && window.ovenPublish) window.ovenPublish(r.oven);
      });
    }
    useEffect(function () { if (tab === 'msg' && !listFresh()) load(); /* eslint-disable-next-line */ }, [tab]);
    async function send() {
      var text = txt.trim();
      if (sendingRef.current || !text) return;               // 🔒 화면 잠금: 보내는 중 다시 누르기 차단
      sendingRef.current = true; setSending(true); setErr('');
      burst(sendBtnRef.current);
      if (!ridRef.current || ridRef.current.text !== text) ridRef.current = { id: rid(), text: text };   // 응답을 못 받아 다시 보내면 같은 번호 → 서버가 한 번만 저장
      var r = null;
      try { r = await GU.authApi('ovenMsg', { text: text, named: named, rid: ridRef.current.id }); } catch (e) { r = null; }
      sendingRef.current = false;
      if (!aliveRef.current) return;
      setSending(false);
      if (!(r && r.ok)) {
        setErr((r && r._netFail) ? '연결이 불안정해요. 쓰신 글은 그대로 있어요 — 다시 누르면 한 번만 전해져요.' : ((r && r.error) || '전하지 못했어요. 잠시 후 다시 시도해 주세요.'));
        return;
      }
      ridRef.current = null;
      setTxt('');
      if (r.msg && !LIST.items.some(function (m) { return m.id === r.msg.id; })) {
        LIST = { items: [r.msg].concat(LIST.items), total: (LIST.total || 0) + 1, more: LIST.more, at: LIST.at, uid: LIST.uid || (GU.session && GU.session.uid) };
        setList(LIST);
      }
      if (r.oven && window.ovenPublish) window.ovenPublish(r.oven, true);
      setPop({ oven: r.dup ? Object.assign({}, r.oven, { d: POINTS.msg }) : r.oven, my: { oldTemp: props.temp, newTemp: props.temp } });
    }
    var left = Math.max(0, g - t), n = txt.length;
    var head = h('div', { className: 'ov-head' },
      h('span', { className: 'ov-kicker' }, '12월 이벤트 · ' + (CFG.PERIOD_LABEL || '')),
      h('div', { className: 'ov-wm', role: 'img', 'aria-label': '대신 감사해U', dangerouslySetInnerHTML: { __html: WORDMARK } }),
      h('p', { className: 'ov-sub' }, '우리가 나눈 감사로 오븐을 데우면,', h('br'), '같은 건물 1층 ', h('b', null, '밀알그린보호작업장'), ' 직원분들께', h('br'), '빵과 응원 한마디를 ', h('b', null, '대신'), ' 전해 드려요.'));
    var seg = on && h('div', { className: 'ov-seg', role: 'tablist' },
      h('button', { type: 'button', role: 'tab', className: tab === 'oven' ? 'on' : '', onClick: function () { setTab('oven'); } }, ico('bread'), '오븐 현황', h('small', null, '다 함께 데우는 중')),
      h('button', { type: 'button', role: 'tab', className: tab === 'msg' ? 'on' : '', onClick: function () { setTab('msg'); } }, h('span', { className: 'ov-ti' }, ico('letter')), '밀알그린보호작업장에', h('br'), '한마디 ', h('span', { className: 'ov-new' }, '+' + POINTS.msg + '°C')));
    var ovenPane = h('div', null,
      h('div', { className: 'ov-zone', style: on ? null : { marginTop: 14 } },
        h(Hearth, { stage: st, t: t, g: g }),
        full && h('div', { className: 'ov-spk', 'aria-hidden': true, dangerouslySetInnerHTML: { __html: SPARK_AT.map(function (q, i) { return '<svg viewBox="0 0 20 20" style="left:' + q[0] + '%;top:' + q[1] + '%;animation-delay:' + (i * 0.27) + 's">' + SPARK + '</svg>'; }).join('') } })),
      full && h('div', { className: 'ov-ding' }, '띵! 맛있는 빵이 완성됐어요! ', ico('bread')),
      h('div', { className: 'ov-st' },
        h('div', { className: 'a' }, info.a),
        h('div', { className: 'b' }, full ? (on ? '목표 달성! 그래도 계속 데울 수 있어요' : '밀알그린보호작업장에 빵을 전하러 갈게요') : (on ? info.b : '다 함께 ' + t + '°C까지 데웠어요!')),
        h('div', { className: 'ov-dots' }, [1, 2, 3, 4, 5].map(function (i) { return h('i', { key: i, className: i < st ? 'on' : (i === st ? 'now' : '') }); }))),
      h('div', { className: 'ov-th', 'aria-label': '오븐 온도 ' + t + '도, 목표 ' + g + '도' },
        h('div', { className: 'ov-th-row' },
          h('div', { className: 'ov-bulb' + (t > 0 ? '' : ' cold') }),
          h('div', { className: 'ov-tube' }, h('div', { className: 'ov-fill', style: { transform: 'scaleX(' + Math.min(p, 100) / 100 + ')' } })),
          h('div', { className: 'ov-mk' + (t > 0 ? '' : ' z'), style: { transform: 'translateX(' + (Math.min(p, 100) - 100) + '%)' } })),
        h('div', { className: 'ov-ticks' }, [0, 25, 50, 75, 100].map(function (q) { return h('span', { key: q, className: p >= q && t > 0 ? 'r' : '', style: { left: q + '%' } }, Math.round(g * q / 100) + '°C'); }))),
      h('div', { className: 'ov-stats' },
        h('div', { className: 'ov-stat' }, h('div', { className: 'k' }, '지금 온도'), h('div', { className: 'v' }, t, h('small', null, '°C'))),
        h('div', { className: 'ov-stat' }, h('div', { className: 'k' }, '달성률'), h('div', { className: 'v' }, Math.floor(p), h('small', null, '%'))),
        full ? h('div', { className: 'ov-stat hot' }, h('div', { className: 'k' }, t > g ? '목표 넘어서' : '목표 달성'), t > g ? h('div', { className: 'v' }, '+' + (t - g), h('small', null, '°C')) : h('div', { className: 'v' }, '🎉'))
          : h('div', { className: 'ov-stat' }, h('div', { className: 'k' }, on ? '목표까지' : '목표 온도'), h('div', { className: 'v' }, on ? left : g, h('small', null, '°C')))),
      on ? h('div', { className: 'ov-ways' },
        h('h3', null, '식빵 온도 올리는 법'),
        h('div', { className: 'ov-way' }, h('span', { className: 'ic' }, ico('letter')), h('span', { className: 't' }, '감사쪽지 1통', h('small', null, '평소처럼 동료에게 감사쪽지를 남기면 빵이 구워져요')), h('span', { className: 'pt' }, '+' + POINTS.note + '°C')),
        h('div', { className: 'ov-way' }, h('span', { className: 'ic' }, ico('diary')), h('span', { className: 't' }, '감사일기 1편', h('small', null, '평소처럼 감사일기를 남기면 빵이 구워져요')), h('span', { className: 'pt' }, '+' + POINTS.diary + '°C')),
        h('button', { type: 'button', className: 'ov-way', onClick: function () { setTab('msg'); } }, h('span', { className: 'ic' }, ico('heart')), h('span', { className: 't' }, '밀알그린보호작업장에 한마디 1개 ›', h('small', null, '밀알그린보호작업장 직원분들께 연말 감사를 나눠요')), h('span', { className: 'pt' }, '+' + POINTS.msg + '°C')),
        h('p', { className: 'ov-note' }, '식빵 온도는 일일 제한 없이 쓸 때마다 올라가요. (내 마음의 온도와는 따로예요)'))
        : h('div', { className: 'ov-end' }, '이벤트가 끝났어요. 함께 데워 주셔서 고마워요!', h('br'), '모인 한마디 ', h('b', null, (o.n || 0) + '개'), '를 빵과 함께 밀알그린보호작업장 직원분들께 전해 드릴게요 💙'));
    var msgPane = h('div', { className: 'ov-mp' },
      h('div', { className: 'ov-intro' },
        h('h3', null, '밀알그린보호작업장 직원분들께 한마디'),
        h('p', null, '같은 건물 1층에서 함께 일하는 동료분들께 응원과 감사를 전해 주세요. 모인 한마디는 ', h('b', null, '빵과 함께'), ' 전해 드려요. 한마디 1개마다 식빵 오븐 ', h('b', null, '+' + POINTS.msg + '°C'), '!')),
      ex.length > 0 && h('div', { className: 'ov-ex' }, h('h4', null, '이렇게 써 보세요'), h('ul', { style: { margin: 0, padding: 0 } }, ex.map(function (x, i) { return h('li', { key: i }, x); }))),
      h('textarea', { className: 'ov-ta', value: txt, maxLength: MAXLEN, placeholder: ph, 'aria-label': '한마디 쓰기', onChange: function (e) { setTxt(e.target.value); if (err) setErr(''); } }),
      h('div', { className: 'ov-meta' },
        h('label', { className: 'ov-chk' }, h('input', { type: 'checkbox', checked: named, onChange: function (e) { setNamed(e.target.checked); } }),
          h('span', null, '이름 함께 전하기' + (GU.session && GU.session.name ? ' (' + (GU.session.dept || '') + ' ' + GU.session.name + ')' : ''))),
        h('span', { className: 'ov-cnt' + (n >= MAXLEN ? ' w' : '') }, n + ' / ' + MAXLEN)),
      h('button', { ref: sendBtnRef, type: 'button', className: 'ov-send', disabled: sending || !txt.trim(), onClick: send }, sending ? '전하는 중…' : ['한마디 보내기', h('span', { key: 'p', className: 'pt' }, '+' + POINTS.msg + '°C')]),
      err && h('p', { className: 'ov-err' }, err),
      h('div', { className: 'ov-wall', ref: wallRef },
        h('div', { className: 'ov-wall-h' }, h('h3', null, '모인 한마디 ', h('b', null, list.total || 0), '개'), h('span', null, '빵과 함께 전해져요')),
        list.items.length === 0 ? h('div', { className: 'ov-empty' }, loading ? '불러오는 중…' : h(React.Fragment, null, '첫 한마디를 남겨 주세요 ', ico('bread')))
          : list.items.slice(0, shown).map(function (m) {
            return h('div', { key: m.id, className: 'ov-msg' + ((Number(m.id) || 0) % 2 ? ' tl' : ' tr') + (m.me ? ' me' : '') },
              h('p', null, glue(m.text)),
              h('div', { className: 'by' }, h('span', null, m.me && h('span', { className: 'ov-me' }, '내 한마디'), h('b', null, m.by)), h('span', null, kstMd(m.ts))));
          }),
        (function () {
          var left = Math.max(0, (list.total || list.items.length) - Math.min(shown, list.items.length));
          var canMore = list.items.length > shown || list.more > 0, canLess = shown > SHOW_FIRST && list.items.length > SHOW_FIRST;
          if (!canMore && !canLess) return null;
          return h('div', { className: 'ov-more-row' },
            canMore && h('button', { type: 'button', className: 'ov-more', disabled: loading, onClick: showMore }, loading ? '불러오는 중…' : '더 보기' + (left > 0 ? ' (' + left + '개 더)' : '')),
            canLess && h('button', { type: 'button', className: 'ov-more ov-less', onClick: showLess }, '접기'));
        })()));
    var admin = props.isAdmin && h('div', { className: 'ov-adm' },
      h('h4', null, '🔑 관리자 · 한마디 모아 전하기'),
      h('p', null, '모인 한마디를 한꺼번에 받아요. 시트 "대신감사해U_한마디"에도 그대로 있어요.'),
      h('div', { className: 'ov-adm-b' },
        h('button', { type: 'button', onClick: admCopy }, '📋 전체 복사'),
        h('button', { type: 'button', onClick: admCsv }, '📥 엑셀(CSV)'),
        h('button', { type: 'button', onClick: admPrint }, '🖨️ 카드 인쇄')));
    return h('div', { className: 'ov-card mb-3 slideUp', style: { animationDelay: '0.11s' } },
      head, seg, tab === 'msg' && on ? msgPane : ovenPane, admin,
      pop && h(OvenSuccess, { kind: 'msg', oven: pop.oven, my: pop.my, autoMs: 3400, onDone: function () { setPop(null); } }));
  }
  function kstMd(ts) { var d = new Date((Number(ts) || 0) + 32400000); return (d.getUTCMonth() + 1) + '/' + d.getUTCDate(); }

  window.GU_OVEN = { OvenCard: OvenCard, MyTempMini: MyTempMini, OvenSuccess: OvenSuccess, stageOf: stageOf };
  try { window.dispatchEvent(new Event('gu-oven-ready')); } catch (e) {}
})();
