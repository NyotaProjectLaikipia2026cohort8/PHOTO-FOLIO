(function(){
"use strict";
const $=(selector,root=document)=>root.querySelector(selector);
const $$=(selector,root=document)=>Array.from(root.querySelectorAll(selector));
const progress=$("#readingProgress");
function updateProgress(){if(!progress)return;const scrollable=document.documentElement.scrollHeight-window.innerHeight;const value=scrollable>0?(window.scrollY/scrollable)*100:0;progress.style.width=Math.min(100,Math.max(0,value))+"%";}
window.addEventListener("scroll",updateProgress,{passive:true});window.addEventListener("resize",updateProgress);updateProgress();
const menu=$(".menu-toggle"),nav=$("#primaryNav");
if(menu&&nav){menu.addEventListener("click",()=>{const open=nav.classList.toggle("is-open");menu.setAttribute("aria-expanded",String(open));menu.setAttribute("aria-label",open?"Close navigation":"Open navigation");});$$("a",nav).forEach(link=>link.addEventListener("click",()=>{nav.classList.remove("is-open");menu.setAttribute("aria-expanded","false");menu.setAttribute("aria-label","Open navigation");}));}
const cards=$$(".gallery-card"),filters=$$(".filter-button"),empty=$("#emptyState");
filters.forEach(button=>button.addEventListener("click",()=>{const category=button.dataset.filter||"all";filters.forEach(item=>{const active=item===button;item.classList.toggle("is-active",active);item.setAttribute("aria-pressed",String(active));});let visible=0;cards.forEach(card=>{const show=category==="all"||card.dataset.category===category;card.classList.toggle("is-hidden",!show);if(show)visible++;});if(empty)empty.hidden=visible!==0;}));
const lightbox=$("#lightbox");
if(lightbox){
 const image=$("figure img",lightbox),title=$(".lightbox-title",lightbox),caption=$(".lightbox-caption",lightbox);
 const close=$(".lightbox-close",lightbox),prev=$(".lightbox-prev",lightbox),next=$(".lightbox-next",lightbox);
 let links=[],current=0,lastFocus=null;
 function refresh(){const link=links[current];if(!link)return;const thumb=$("img",link);image.src=thumb.currentSrc||thumb.src;image.alt=thumb.alt;title.textContent=link.dataset.title||thumb.alt;caption.textContent=link.dataset.caption||"";prev.disabled=links.length<2;next.disabled=links.length<2;}
 function open(link){links=$$("a[data-lightbox]").filter(a=>!a.closest(".gallery-card")||!a.closest(".gallery-card").classList.contains("is-hidden"));current=links.indexOf(link);if(current<0)return;lastFocus=document.activeElement;refresh();lightbox.classList.add("is-open");lightbox.setAttribute("aria-hidden","false");document.body.classList.add("no-scroll");close.focus();}
 function hide(){lightbox.classList.remove("is-open");lightbox.setAttribute("aria-hidden","true");document.body.classList.remove("no-scroll");image.removeAttribute("src");if(lastFocus&&lastFocus.focus)lastFocus.focus();}
 function move(step){current=(current+step+links.length)%links.length;refresh();}
 $$("a[data-lightbox]").forEach(link=>link.addEventListener("click",event=>{event.preventDefault();open(link);}));
 close.addEventListener("click",hide);prev.addEventListener("click",()=>move(-1));next.addEventListener("click",()=>move(1));
 lightbox.addEventListener("click",event=>{if(event.target===lightbox)hide();});
 document.addEventListener("keydown",event=>{if(!lightbox.classList.contains("is-open"))return;if(event.key==="Escape")hide();if(event.key==="ArrowLeft")move(-1);if(event.key==="ArrowRight")move(1);});
}
const recordImage=$("#recordImage");
if(recordImage){
 const records={
 "gallery-1.jpg":["Chapter 01 · Listening & Orientation","Beginning with a shared purpose","The opening chapter of a shared learning journey: listening carefully, building connection and establishing a common purpose."],
 "gallery-2.jpg":["Chapter 02 · Practical Life & Work Skills","Learning by doing","Practical experiences connect training with everyday work, life skills and the confidence to apply new knowledge."],
 "gallery-3.jpg":["Chapter 03 · Mentorship & Guidance","Guidance that strengthens possibility","Mentorship creates space for reflection, encouragement and direction throughout the Cohort 8 experience."],
 "gallery-4.jpg":["Chapter 04 · Team Collaboration","Progress through one another","Peer learning and collective effort turn individual strengths into shared progress."],
 "gallery-5.jpg":["Chapter 05 · Inclusive Empowerment","Opportunity with dignity","A chapter about agency, visibility and meaningful participation for every trainee."],
 "gallery-6.jpg":["Chapter 06 · Leadership in Practice","Leadership alongside the cohort","Coordination is most meaningful when it listens, supports and brings people together."],
 "gallery-7.jpg":["Chapter 07 · Community Participation","Learning in community","The cohort story extends beyond individual learning into connection and active participation."],
 "gallery-8.jpg":["Chapter 08 · Environmental Action","Planting a living legacy","Environmental stewardship turns shared responsibility into practical action for the future."],
 "gallery-9.jpg":["Chapter 08 · Environmental Action","Care made visible","A field record of shared responsibility for the local environment and the places communities call home."],
 "gallery-10.jpg":["Chapter 09 · Reflection & Impact","Remembering what we build","Preserving milestones helps ensure that learning, partnerships and service remain part of the public record."],
 "gallery-11.jpg":["Chapter 09 · Reflection & Impact","The people behind the progress","A documentary frame from the wider Cohort 8 experience, recognising participation and shared achievement."],
 "gallery-11-1.jpg":["Cohort 8 · Peer Connection","Stronger together","Peer connection and everyday encouragement help shape a learning community."],
 "gallery-11-2.jpg":["Cohort 8 · Inclusion & Belonging","Every voice matters","Inclusion means creating room for every participant to contribute and be recognised."],
 "gallery-11-3.jpg":["Cohort 8 · Environmental Legacy","Care for the next generation","Environmental action is a shared responsibility and an investment in the future."],
 "gallery-11-4.jpg":["Cohort 8 · Learning Carried Forward","Taking the journey forward","A closing record of practical learning and the experiences each participant carries forward."]
 };
 const requested=new URLSearchParams(window.location.search).get("image");
 const safeName=Object.prototype.hasOwnProperty.call(records,requested)?requested:"gallery-1.jpg";
 const record=records[safeName];recordImage.src="assets/img/gallery/"+safeName;recordImage.alt=record[1]+" — NYOTA Laikipia County Cohort 8 field record";
 const chapter=$("#recordChapter"),heading=$("#recordHeading"),title=$("#recordTitle"),caption=$("#recordCaption");
 if(chapter)chapter.textContent=record[0].toUpperCase();if(title)title.textContent=record[1];if(caption)caption.textContent=record[2];if(heading)heading.innerHTML=record[1].replace(/&/g,"&amp;")+" <i>in the journey.</i>";
 document.title=record[1]+" | NYOTA Cohort 8";
}
const form=$("#contactForm"),status=$("#formStatus");
if(form){
 const APPS_SCRIPT_URL="https://script.google.com/macros/s/AKfycbwK6SigTLBwvgRkLed9hcCWL10ImlzR39F6q275Crf4lSU79UwBHCS39r1ydSyisDM/exec";
 form.addEventListener("submit",async event=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  const data=new FormData(form);
  const payload=new URLSearchParams();
  ["name","email","topic","subject","message","website"].forEach(key=>payload.set(key,String(data.get(key)||"").trim()));
  const button=form.querySelector('button[type="submit"]');
  if(APPS_SCRIPT_URL==="PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE"){
   if(status)status.textContent="The contact form backend is not configured yet. Please email samterrencekabatha@gmail.com directly.";
   return;
  }
  if(button){button.disabled=true;button.textContent="Sending enquiry…";}
  if(status)status.textContent="Sending your enquiry securely to the Cohort 8 contact desk…";
  try{
   await fetch(APPS_SCRIPT_URL,{method:"POST",mode:"no-cors",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body:payload.toString()});
   form.reset();
   if(status)status.textContent="Your enquiry has been sent to the contact endpoint. Because Google Apps Script uses a cross-origin no-cors request, this page cannot verify the spreadsheet write. If you need confirmation, email samterrencekabatha@gmail.com.";
  }catch(error){
   if(status)status.textContent="We could not send the enquiry. Please email samterrencekabatha@gmail.com directly.";
  }finally{
   if(button){button.disabled=false;button.textContent="Send enquiry ↗";}
  }
 });
}
const copy=$("#copyEmail");
if(copy){copy.addEventListener("click",async()=>{const address="samterrencekabatha@gmail.com";try{await navigator.clipboard.writeText(address);copy.textContent="Email address copied";}catch(error){const helper=document.createElement("textarea");helper.value=address;helper.setAttribute("readonly","");helper.style.position="absolute";helper.style.left="-9999px";document.body.appendChild(helper);helper.select();const copied=document.execCommand("copy");helper.remove();copy.textContent=copied?"Email address copied":"Email: "+address;} });}
})();