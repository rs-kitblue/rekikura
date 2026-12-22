window.KDStyle=`
:host{all:initial;color:#123957;font:600 14px/1.5 "Yu Gothic UI","Meiryo",sans-serif;user-select:none;-webkit-user-select:none;touch-action:auto;--edge:clamp(12px,2vw,32px);--navy:#103e62;--accent:#ffc445;--teal:#008787}
*{box-sizing:border-box}[hidden]{display:none!important}main,#view,#pins,#shade,#boot{position:absolute;inset:0;width:100%;height:100%;overflow:hidden}
#view{outline:0;touch-action:none}button{display:inline-flex;align-items:center;justify-content:center;gap:7px;font:inherit;color:inherit;cursor:pointer;border:0;background:transparent;padding:0;touch-action:none;-webkit-tap-highlight-color:transparent}
button:focus-visible{outline:3px solid #f9a01a}button:active{scale:.96}
button svg,#progress svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.glass,.drivekeys button{background:#fcffffe3;border:1px solid #ffffffeb;box-shadow:0 5px 22px #0b324026,inset 0 1px #fff;backdrop-filter:blur(15px);border-radius:24px}
.brand,#progress,nav,#map,#meter,#prompt,#hint,.drivekeys,#toast{position:absolute;display:flex;align-items:center}
.brand,nav,#progress{top:var(--edge);height:54px}
.brand{left:var(--edge);gap:8px;padding:0 19px 0 13px;font:italic 1000 19px/.98 Arial,sans-serif;letter-spacing:-.7px;border-radius:18px}
.brand svg{width:45px}.brand i{color:#028e99}.brand small{display:block;margin-top:5px;font:800 8px/1 Arial,sans-serif;letter-spacing:1.76px}
nav{right:var(--edge);padding:5px;gap:2px;border-radius:28px}nav button{width:41px;height:41px;border-radius:25px}nav button:hover,.pair button:hover,section button:hover,.row:hover{background:#deecef}#end{width:auto;padding:0 17px;background:var(--navy);color:white;font-size:13px}#end:hover,.primary:hover{background:#08767e}
#progress,#prompt,#hint,#toast{left:50%;transform:translateX(-50%);white-space:nowrap}#progress{gap:6px;height:46px;top:calc(var(--edge) + 4px);padding:0 19px;font:700 15px Arial;color:#4b6879}#progress b{font-size:22px;color:var(--navy)}#progress svg{color:#137d87;fill:#94e1cf}
#map,#meter,.drivekeys,#hint,#prompt{bottom:var(--edge)}
#map{left:var(--edge);width:clamp(160px,16vw,241px);overflow:hidden;border:4px solid #ffffffed;background:#379ab9;border-radius:22px}#map canvas{width:100%}
#meter{right:var(--edge);gap:7px;padding:8px 13px 8px 20px;border-radius:36px;font:700 12px Arial}
#meter strong{font:italic 900 35px Arial;min-width:39px;text-align:right}#meter b{background:var(--navy);border-radius:50%;color:white;padding:7px 9px;margin-left:8px}
#here{position:absolute;transform:translate(-50%,-100%);font:bold 17px Arial;color:#06446c;text-shadow:0 0 4px white,0 0 4px white,0 0 4px white;pointer-events:none}
#pins{pointer-events:none}.pin{pointer-events:auto;position:absolute;width:36px;height:36px;transform:translate(-50%,-100%);border-radius:50%;font:900 16px Arial;background:var(--accent);border:3px solid #fff;box-shadow:0 3px 9px #09294a60;color:#143956}
.pin:after{content:"";position:absolute;top:100%;border:6px solid transparent;border-top:9px solid white}.pin.done{background:var(--teal);color:white}.pin.tiny{width:25px;height:25px;border-width:2px;font-size:12px}.pin.tiny:after{border-width:4px;border-top-width:6px}
#prompt{background:#103c5aed;color:white;max-width:min(92vw,600px);padding:10px 21px 10px 10px;border-radius:32px;box-shadow:0 6px 18px #13355845;gap:9px}
#prompt span{white-space:normal;text-align:left}#prompt b{background:var(--accent);color:var(--navy);border-radius:50%;font:900 16px/35px Arial;width:35px;flex:none}
#hint,#toast{padding:13px 19px;font-size:13px;pointer-events:none}kbd{font:700 12px Arial;border-radius:6px;background:#fff;color:var(--navy);border:1px solid #c9dbdf;border-bottom-width:3px;padding:3px 7px}
#hint em,.drivekeys{display:none}#toast{top:calc(var(--edge) + 73px);white-space:normal;text-align:center;width:max-content;max-width:88vw;background:#113a58de;color:white;border:0}
#shade,#boot{display:grid;place-items:center;background:#09304f55;backdrop-filter:blur(4px);padding:14px;touch-action:pan-y}
#boot{background:#e9f7fb;letter-spacing:2px}article.glass{position:relative;width:min(435px,100%);max-height:100%;overflow:auto;padding:30px;background:#fffffff5;overscroll-behavior:contain;touch-action:pan-y}
article small{font:800 12px Arial;letter-spacing:1.8px;color:#087e86}h1{font-size:22px;margin:8px 18px 18px 0;line-height:1.45}p{font-size:16px;line-height:1.94;font-weight:500;margin:12px 0 18px}
article button{touch-action:pan-y}#close{position:absolute;right:15px;top:15px;width:35px;height:35px;background:#eaf3f6;border-radius:50%}
.future{font-size:12px;padding:4px 10px;border-radius:12px;background:#ffedbd}.primary,.pair button{width:100%;background:var(--navy);border-radius:25px;height:46px;color:white;margin-top:12px}
section,.pair,.row{display:flex;align-items:center;gap:9px}section{margin:0 0 16px;justify-content:space-between}section div{display:flex;background:#e6eef0;border-radius:19px;padding:3px;width:77%}section button{flex:1;border-radius:20px;height:34px;font-size:13px}section .active{background:white;box-shadow:0 2px 5px #09304f20;color:#008483}section input{width:51%;accent-color:#008788;touch-action:auto}
.pair button{background:#e0f0f1;color:#075770;margin:0}.pair button:first-child{background:#ffdfae;color:#814423}details{margin-top:16px}summary{cursor:pointer}details p{font-size:13px}
.row{width:100%;justify-content:flex-start;text-align:left;padding:10px 0;border-bottom:1px solid #bdd3dc;font-size:13px}.row b{width:28px;line-height:28px;text-align:center;background:#ffdf87;border-radius:50%;flex:none}
.confetti{position:absolute;top:-18px;width:9px;height:17px;animation:drop 2s linear forwards;pointer-events:none}@keyframes drop{to{transform:translate(20px,110vh) rotate(650deg)}}
@media(pointer:coarse),(max-width:800px),(max-height:520px){
.brand,nav,#progress{height:42px;top:12px}.brand{font-size:14px;padding:0 11px;gap:4px}.brand svg{width:31px}.brand small{font-size:6px;letter-spacing:1.16px}nav{padding:2px}nav button{height:36px;width:36px}#end{width:36px;padding:0}#end span,#hint span,#prompt kbd{display:none}#progress{padding:0 12px;font-size:13px}#progress b{font-size:17px}
#meter{bottom:104px;font-size:10px;padding:3px 10px}#meter strong{font-size:21px;min-width:25px}#meter b{padding:4px 6px;margin:0}#map{bottom:104px;width:122px;border-radius:14px;border-width:3px}
.drivekeys{display:flex;gap:10px;bottom:max(18px,env(safe-area-inset-bottom))}.left{left:var(--edge)}.right{right:var(--edge)}.drivekeys button{width:68px;height:68px;flex-direction:column;gap:3px;border-radius:50%;font-size:10px}.drivekeys svg{width:26px;height:26px}.drivekeys [data-key=up]{background:#ffcb4c}.drivekeys .pressed{background:#123f5a;color:white}
#hint{display:none}#prompt{max-width:calc(100% - 356px);font-size:12px;padding:8px 14px;gap:6px;bottom:25px}#prompt b{width:25px;font-size:12px;line-height:25px}#toast{top:65px;font-size:12px}
.pin.tiny{width:20px;height:20px;font-size:10px}
}
@media(max-width:610px){.brand div{display:none}.brand{padding:0 6px}#progress{left:70px;transform:none}#prompt{max-width:95%;bottom:200px}#hint{display:block;bottom:200px}#hint em{display:block;font-style:normal}#map{width:102px}.drivekeys button{width:clamp(54px,16vw,67px);height:clamp(54px,16vw,67px)}article.glass{padding:23px}}
@media(max-height:420px){#map{width:99px}#meter,#map{bottom:91px}.drivekeys button{width:60px;height:60px}#prompt{max-width:calc(100% - 315px)}}
`;
window.KDStyle+="\n.pin.bonus{color:#fff;background:#1769a9}.pin.gold{background:#ef6836;color:white;font-size:21px}\nmain.photo>:not(#postcard):not(#view){display:none!important}\n#postcard{position:absolute;bottom:4%;left:50%;transform:translateX(-50%);width:min(94%,630px);background:#113354c9;color:white;padding:15px 16px 15px 22px;display:flex;gap:18px;align-items:center;justify-content:space-between;border-radius:20px;backdrop-filter:blur(15px)}\n#postcard b{display:block;font-size:18px}#postcard span{font-size:12px;font-weight:500}#backView,.scenic{padding:11px 17px;font-weight:700;border-radius:23px;background:#ffdc8e;color:#533412;flex:none}\n.scenic{display:flex;width:100%;font-size:16px;margin-bottom:10px}\n@media(max-width:650px){#postcard span{display:none}}@media(max-height:510px){#postcard{padding:9px 15px;bottom:3%}#postcard b{font-size:15px}}"
window.KDStyle+=`
main.reading>:not(#view):not(#shade){display:none!important}
main.reading #shade{display:flex;align-items:center;justify-content:flex-end;padding:clamp(10px,2.1vw,32px);background:linear-gradient(90deg,transparent 23%,#07263a0e 53%,#07263a65);backdrop-filter:none}
#shade article.study{width:min(44vw,410px);padding:24px 24px 21px;border-radius:24px;background:#fffffff5;box-shadow:0 12px 50px #05223833;opacity:0;transform:translateY(14px);transition:opacity .28s,transform .34s;white-space:normal;text-align:left}
main.arrived #shade article.study{transform:translateY(0);opacity:1}
.study header{display:flex;gap:12px;align-items:center;padding-right:34px}
.study header b{border-radius:50%;color:#123b60;background:#ffcb4c;display:grid;place-items:center;width:32px;height:32px;font:900 17px Arial}
.study header small{letter-spacing:1.55px;color:#137477}
.study h1{font-size:clamp(19px,1.85vw,24px);line-height:1.43;letter-spacing:.01em;margin:13px 0 10px;text-wrap:balance;color:#113e69}
.study p{font-size:15px;line-height:1.8;margin:7px 0 14px;letter-spacing:.02em}
.study .idea{display:inline-block;background:#fff1cc;line-height:1.6;font-size:12px;color:#864708;border-radius:8px;padding:1px 8px}
.study aside{display:flex;gap:14px;align-items:center;padding:14px;background:#edf6fa;border-radius:17px}
.study .art{width:34%;flex:none;display:flex;gap:3px;align-items:center;justify-content:center}
.art img{display:block;max-width:100%;max-height:138px;min-width:0;object-fit:contain;border-radius:10px}
.study .term b{font-size:15px;color:#0f4d81}
.study aside p{font-size:13px;line-height:1.72;margin:4px 0 0;color:#29485e}
.study footer{font-size:10px;color:#4e697c;letter-spacing:.04em;margin:8px 0 0;text-align:right;font-weight:500}
.study .primary{background:#0b5768} .study .primary:hover{background:#008279}
@media(max-width:679px) and (orientation:portrait){
 main.reading #shade{justify-content:center;align-items:flex-end;padding:9px;background:linear-gradient(180deg,transparent 22%,#07263a50)}
 #shade article.study{width:100%;max-height:53dvh;padding:15px 17px;border-radius:19px}
 .study header b{width:26px;height:26px;font-size:14px}.study #close{top:10px;right:10px}
 .study h1{font-size:18px;line-height:1.35;margin:8px 0 5px}.study .idea{float:left;margin-right:8px;font-size:11px}
 .study p{font-size:14px;line-height:1.6;margin:6px 0 11px}.study aside{padding:9px;gap:10px}
 .study .art{width:28%}.study .art img{max-height:100px}.study .primary{height:39px;margin-top:7px}
}
@media(max-height:590px) and (orientation:landscape){
 #shade article.study{padding:12px 16px;border-radius:16px;width:min(46vw,430px)}
 .study h1{font-size:16px;margin:6px 0}.study p,.study aside p{font-size:12px;line-height:1.48;margin:4px 0 7px}
 .study .art{width:28%}.study aside{gap:9px;padding:8px}.art img{max-height:87px}.study .term b{font-size:13px}
 .study header b{width:24px;height:24px;font-size:13px}.study #close{top:7px;right:9px;width:30px;height:30px}
 .study .idea{float:left;font-size:10px;margin-right:6px}.study footer{font-size:9px;margin-top:4px}.study .primary{height:33px;margin-top:6px}
}
@media(prefers-reduced-motion:reduce){#shade article.study{transition:none}}
`
