"use strict";
const games=[
 {name:"Pixel Dash",title:"PIXEL<br>DASH",file:"pixel-dash",pl:"Przygodowa platformówka 2.5D. Przemierzaj latające wyspy, odkrywaj niezwykłe krainy i pobijaj własne rekordy.",en:"A 2.5D adventure platformer. Traverse floating islands, discover extraordinary lands and beat your own records.",features:{pl:["Przygodowe krainy i modułowe wyspy","Pułapki, monety i ulepszenia","Rozgrywka endless runner"],en:["Adventure biomes and modular islands","Traps, coins and upgrades","Endless runner gameplay"]}},
 {name:"Wolfbound",title:"WOLFBOUND",file:"wolfbound",pl:"High Fantasy Action RPG. Wyrusz jako wygnany wilczy król, odkrywaj dzikie krainy i odzyskaj utracone królestwo.",en:"High fantasy action RPG. Set out as an exiled wolf king, explore wild lands and reclaim your lost kingdom.",features:{pl:["Walka, bossowie i rozwój postaci","Świat fantasy i zadania","Towarzysz, lis Bob"],en:["Combat, bosses and character progression","Fantasy world and quests","A fox companion named Bob"]}},
 {name:"Rift Arena",title:"RIFT<br>ARENA",file:"rift-arena",pl:"Arena FPS. Rywalizuj na opustoszałych mapach i rozwijaj swoje umiejętności w trybach treningowych.",en:"Arena FPS. Compete on abandoned maps and develop your skills in training modes.",features:{pl:["Deathmatch i Team Deathmatch","Trening oraz boty","Rozgrywka na arenach"],en:["Deathmatch and Team Deathmatch","Training and bots","Arena gameplay"]}}
];
let lang="pl",selected=0,detailIndex=0;
try{if(localStorage.getItem("nova-byte-language")==="en")lang="en"}catch{}
const $=q=>document.querySelector(q);
const tabs=[...document.querySelectorAll(".game-tab")], dlg=$("#game-dialog");
function selectGame(i){selected=i;const game=games[i];$("#hero-title").innerHTML=game.title;$("#hero-title").classList.toggle("wide-title",i===1);$("#hero-desc").textContent=game[lang];$("#hero-image").style.backgroundImage='url("assets/'+game.file+'.webp")';$(".hero").setAttribute("aria-label",game.name);tabs.forEach((b,j)=>{b.classList.toggle("active",j===i);b.setAttribute("aria-pressed",String(j===i));});}
function fillDialog(i){detailIndex=i;const game=games[i];$("#dialog-title").textContent=game.name;$("#dialog-desc").textContent=game[lang];$("#dialog-art").style.backgroundImage='url("assets/'+game.file+'.webp")';$("#dialog-features").replaceChildren(...game.features[lang].map(x=>{const li=document.createElement("li");li.textContent=x;return li;}));}
function openGame(i){fillDialog(i);if(!dlg.open)dlg.showModal();}
function translate(){document.documentElement.lang=lang;document.querySelectorAll("[data-pl]").forEach(el=>{el.textContent=el.dataset[lang];});$("#lang").textContent=lang==="pl"?"EN":"PL";$("#lang").setAttribute("aria-label",lang==="pl"?"Change language to English":"Zmień język na polski");$("#dialog-close").setAttribute("aria-label",lang==="pl"?"Zamknij":"Close");$("#nav").setAttribute("aria-label",lang==="pl"?"Menu główne":"Main menu");selectGame(selected);if(dlg.open)fillDialog(detailIndex);}
tabs.forEach((b,i)=>b.addEventListener("click",()=>selectGame(i)));
document.querySelectorAll("[data-detail]").forEach(b=>b.addEventListener("click",()=>openGame(Number(b.dataset.detail))));
$("#hero-details").addEventListener("click",()=>openGame(selected));
$("#dialog-close").addEventListener("click",()=>dlg.close());
dlg.addEventListener("click",e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();}});
$("#lang").addEventListener("click",()=>{lang=lang==="pl"?"en":"pl";try{localStorage.setItem("nova-byte-language",lang)}catch{}translate();});
const menu=$(".menu-toggle"),nav=$("#nav");menu.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});
nav.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>{nav.classList.remove("open");menu.setAttribute("aria-expanded","false");}));
function active(){const hash=location.hash||"#start";nav.querySelectorAll("a").forEach(a=>a.hash===hash?a.setAttribute("aria-current","location"):a.removeAttribute("aria-current"));}
window.addEventListener("hashchange",active);active();translate();
