// Menu bar motion and controls
(()=>{
const top=document.querySelector(".top"),bar=top.querySelector(".hbar"),glass=top.querySelector(".glass"),sheet=top.querySelector(".sheet"),menu=top.querySelector(".menu"),list=menu.querySelector("ul"),burger=top.querySelector(".burger"),wide=matchMedia("(min-width:861px)");
const items=[...list.querySelectorAll(".item")],drop=a=>a.parentNode.querySelector(".drop");
const stuck=()=>top.classList.toggle("stuck",scrollY>8);addEventListener("scroll",stuck,{passive:true});stuck();
const pill=document.createElement("li");pill.className="pill";pill.setAttribute("aria-hidden","true");list.append(pill);
let open=null,timer=0;
// The highlight follows the pointer and returns to the current page
const here=()=>items.find(a=>a.hasAttribute("aria-current"));
const mark=a=>{if(!a){pill.classList.remove("on","slide");return}const li=a.parentNode;pill.style.setProperty("--l",li.offsetLeft+"px");pill.style.setProperty("--w",li.offsetWidth+"px");if(pill.classList.contains("on"))pill.classList.add("slide");else{pill.offsetWidth;pill.classList.add("on")}};
const rest=()=>{if(wide.matches)mark(open||here())};
const show=a=>{clearTimeout(timer);if(a===open)return;top.classList.add("warm");const was=open,dir=was&&a?Math.sign(items.indexOf(a)-items.indexOf(was)):0;
 if(was){was.setAttribute("aria-expanded","false");drop(was).style.setProperty("--dir",-dir);drop(was).classList.remove("on")}
 open=a;
 if(a){const d=drop(a);d.style.transition="none";d.style.setProperty("--dir",dir);d.offsetWidth;d.style.transition="";a.setAttribute("aria-expanded","true");d.classList.add("on");sheet.style.setProperty("--h",d.offsetHeight+"px")}
 top.classList.toggle("is-open",!!a||top.classList.contains("unfold"));rest()};
const later=(a,ms)=>{clearTimeout(timer);timer=setTimeout(()=>show(a),ms)};
const unfold=on=>{if(on)top.classList.add("warm");else show(null);top.classList.toggle("unfold",on);top.classList.toggle("is-open",on);burger.setAttribute("aria-expanded",on);document.documentElement.style.overflow=on?"hidden":""};
const shut=()=>{unfold(false);rest()};
for(const a of items){const d=drop(a);
 a.addEventListener("pointerenter",e=>{if(e.pointerType!=="mouse"||!wide.matches)return;mark(a);later(d?a:null,open?40:90)});
 // A mouse click opens the page directly; touch and keyboard open the menu first
 if(d)a.addEventListener("click",e=>{if(wide.matches&&e.detail&&e.pointerType==="mouse")return;e.preventDefault();e.stopPropagation();show(open===a?null:a)})}
bar.addEventListener("pointerenter",e=>{if(e.pointerType==="mouse")top.classList.add("warm");clearTimeout(timer)});
bar.addEventListener("pointerleave",e=>{if(e.pointerType==="mouse"&&wide.matches){later(null,220);if(!open)rest()}});
list.addEventListener("pointerleave",rest);
bar.addEventListener("pointermove",e=>{const r=bar.getBoundingClientRect();glass.style.setProperty("--x",e.clientX-r.left+"px");glass.style.setProperty("--y",e.clientY-r.top+"px")});
bar.addEventListener("click",e=>{if(e.target.closest("a"))shut()});
burger.addEventListener("click",()=>unfold(!top.classList.contains("unfold")));
document.addEventListener("pointerdown",e=>{if((open||top.classList.contains("unfold"))&&!bar.contains(e.target))shut()});
document.addEventListener("keydown",e=>{if(e.key!=="Escape")return;const back=wide.matches?open:top.classList.contains("unfold")&&burger;if(back){const inside=bar.contains(document.activeElement);shut();if(inside)back.focus()}});
bar.addEventListener("focusout",e=>{if(e.relatedTarget&&!bar.contains(e.relatedTarget))shut()});
wide.addEventListener("change",shut);
addEventListener("resize",()=>{if(wide.matches&&open)sheet.style.setProperty("--h",drop(open).offsetHeight+"px")});
new ResizeObserver(rest).observe(list);
// Current page and section
const now=()=>{menu.querySelectorAll(".thumbs a").forEach(a=>a.classList.toggle("now",a.getAttribute("href")===location.hash));rest()};
new MutationObserver(now).observe(list,{subtree:true,attributes:true,attributeFilter:["aria-current"]});
addEventListener("hashchange",()=>setTimeout(now));now();
})();
