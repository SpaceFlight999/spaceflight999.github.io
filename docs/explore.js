"use strict";

function navigation() {
  const groups = all(".nav-group");
  const mobile = find("#menu-switch");
  const nav = find(".main-nav");
  const compact = matchMedia("(max-width: 820px)");
  if (!hero) {
    const here = new URL(location.href);
    for (const link of all(".nav-panel a", nav)) {
      const url = new URL(link.href);
      if (url.origin === here.origin && url.pathname === here.pathname && !url.hash) link.setAttribute("aria-current", "page");
    }
  }
  let timer;
  function closeGroups(except) {
    for (const group of groups) if (group !== except) group.open = false;
  }
  function setMobile(open) {
    nav.classList.toggle("expanded", open);
    mobile.setAttribute("aria-expanded", String(open));
    if (!open) closeGroups();
  }
  mobile.addEventListener("click", () => setMobile(!nav.classList.contains("expanded")));
  compact.addEventListener("change", () => setMobile(false));
  for (const group of groups) {
    group.addEventListener("pointerenter", (e) => {
      if (compact.matches || e.pointerType !== "mouse") return;
      clearTimeout(timer); closeGroups(group); group.open = true;
    });
    group.addEventListener("pointerleave", () => {
      if (!compact.matches) timer = setTimeout(() => { if (!group.contains(document.activeElement)) group.open = false; }, 180);
    });
    group.querySelector("summary").addEventListener("click", (e) => {
      if (group.open && !compact.matches && e.detail && group.matches(":hover")) { e.preventDefault(); return; }
      closeGroups(group);
    });
    group.addEventListener("focusout", (e) => { if (!group.contains(e.relatedTarget)) group.open = false; });
  }
  document.addEventListener("click", (e) => {
    if (dialog.contains(e.target)) return;
    if (e.target.closest(".main-nav a") || !e.target.closest(".masthead")) setMobile(false);
  });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || dialog.open || document.querySelector(".pswp--open")) return;
    const group = groups.find(node => node.open);
    if (group) { group.open = false; group.querySelector("summary").focus(); }
    else if (nav.classList.contains("expanded")) { setMobile(false); mobile.focus(); }
  });
  const theme = find(".theme-switch");
  function syncLabel() {
    theme.setAttribute("aria-label", document.documentElement.dataset.theme === "night" ? "换成日间配色" : "换成夜间配色");
    theme.title = theme.getAttribute("aria-label");
  }
  theme.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "night" ? "day" : "night";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("bloom-theme", next); } catch {}
    syncLabel();
  });
  syncLabel();
}
navigation();

for (const filter of all(".tool-filter")) {
  const entries = all("[data-group]", filter.nextElementSibling);
  filter.addEventListener("click", (e) => {
    const selected = e.target.closest("[data-show]");
    if (!selected) return;
    for (const button of filter.children) button.setAttribute("aria-pressed", String(selected === button));
    for (const entry of entries) entry.hidden = Boolean(selected.dataset.show && entry.dataset.group !== selected.dataset.show);
  });
}

function projectShelf() {
  const shelf = find("#project-list"), controls = find(".project-controls");
  if (!shelf || !controls) return;
  const cards = all(".work-entry", shelf), status = controls.querySelector("output"), cycle = find("#cycle-projects");
  let interval = 0, visible = false;
  const current = () => cards.reduce((best,card,i) => Math.abs(card.offsetTop-shelf.scrollTop) < Math.abs(cards[best].offsetTop-shelf.scrollTop) ? i : best, 0);
  function move(index) {
    shelf.scrollTo({top:cards[index].offsetTop,behavior:reduceMotion.matches || document.body.classList.contains("motion-off") ? "instant" : "smooth"});
  }
  function stop() { clearInterval(interval); interval = 0; cycle.setAttribute("aria-pressed","false"); cycle.textContent = "轮播项目"; }
  function show() {
    const i = current();
    status.textContent = (i+1)+" / "+cards.length;
    for (const a of all(".work-index a")) {
      if (a.hash === "#"+cards[i].id) a.setAttribute("aria-current","location"); else a.removeAttribute("aria-current");
    }
  }
  controls.addEventListener("click", e => {
    const step = e.target.closest("[data-step]");
    if (step) { stop(); move((current()+Number(step.dataset.step)+cards.length)%cards.length); }
  });
  cycle.addEventListener("click", () => {
    if (interval) return stop();
    cycle.setAttribute("aria-pressed","true"); cycle.textContent = "停止轮播";
    interval = setInterval(() => { if (visible && !document.hidden && !dialog.open) move((current()+1)%cards.length); }, 5500);
  });
  shelf.addEventListener("keydown", e => {
    if (e.target !== shelf || !["ArrowDown","ArrowUp","Home","End"].includes(e.key)) return;
    e.preventDefault(); stop();
    move(e.key==="Home" ? 0 : e.key==="End" ? cards.length-1 : Math.max(0,Math.min(cards.length-1,current()+(e.key==="ArrowDown"?1:-1))));
  });
  for(const event of ["wheel","pointerdown","focusin"]) shelf.addEventListener(event, stop, {passive:true});
  find(".work-index").addEventListener("click",stop);
  shelf.addEventListener("scroll",show,{passive:true});
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting; if(!visible) stop();}).observe(shelf);
  show();
}
projectShelf();

function setupGallery() {
  const gallery = find("#gallery");
  gallery.addEventListener("click", e => {
    const link = e.target.closest("a");
    if (!link || !window.PhotoSwipe || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    const images = all("a:not([hidden])",gallery);
    const viewer = new PhotoSwipe({dataSource:images.map(a=>({src:a.href,width:+a.dataset.width,height:+a.dataset.height,alt:a.querySelector("img").alt})),index:images.indexOf(link),bgOpacity:.94,showHideAnimationType:reduceMotion.matches?"none":"fade",closeTitle:"关闭",zoomTitle:"放大或缩小",arrowPrevTitle:"上一幅",arrowNextTitle:"下一幅"});
    viewer.init();
  });
  const canvas=find(".negative canvas"), img=find(".negative img"), ctx=canvas.getContext("2d");
  if (!ctx) return;
  const pixel=document.createElement("canvas"), mask=document.createElement("canvas");
  const small=pixel.getContext("2d"), ink=mask.getContext("2d");
  let drag=false;
  function render(cursor) {
    if (!img.naturalWidth) return;
    ctx.globalCompositeOperation="source-over"; ctx.imageSmoothingEnabled=false;
    ctx.drawImage(pixel,0,0,canvas.width,canvas.height);
    ctx.globalCompositeOperation="destination-out"; ctx.drawImage(mask,0,0);
    if(cursor) spot(ctx,cursor);
    ctx.globalCompositeOperation="source-over";
  }
  function spot(context,p) { context.beginPath(); context.arc(p.x,p.y,canvas.width*.075,0,Math.PI*2); context.fill(); }
  function reset() {
    if (!img.naturalWidth) return;
    canvas.width=mask.width=800; canvas.height=mask.height=Math.round(800*img.naturalHeight/img.naturalWidth);
    pixel.width=42; pixel.height=Math.max(1,Math.round(42*canvas.height/800));
    small.drawImage(img,0,0,pixel.width,pixel.height); canvas.hidden=false; render();
  }
  function brush(e) {
    const r=canvas.getBoundingClientRect(), p={x:(e.clientX-r.x)*canvas.width/r.width,y:(e.clientY-r.y)*canvas.height/r.height};
    if(drag)spot(ink,p); render(p);
  }
  canvas.addEventListener("pointerdown",e=>{drag=true;canvas.setPointerCapture(e.pointerId);brush(e)});
  canvas.addEventListener("pointermove",brush);
  canvas.addEventListener("lostpointercapture",()=>{drag=false;render()});
  canvas.addEventListener("pointerleave",()=>{if(!drag)render()});
  find("#reveal-reset").onclick=reset;
  find("#reveal-all").onclick=()=>{canvas.hidden=true};
  find("#dark-slide").onchange=e=>{const selected=e.target.selectedOptions[0]; img.alt=selected.textContent; img.src=selected.value};
  img.addEventListener("load",reset); reset();
}
if(find("#gallery")) setupGallery();

function setupLookup() {
  const input=find("#lookup"), form=input.form;
  const run=()=>{const count=matchResults(find("#lookup-results"),input.value);find("#lookup-count").textContent=count+" 篇";};
  input.value=new URL(location.href).searchParams.get("q")||""; run();
  input.oninput=run;
  form.onsubmit=e=>{e.preventDefault();const url=new URL(location.href);if(input.value.trim())url.searchParams.set("q",input.value.trim());else url.searchParams.delete("q");try{history.replaceState(null,"",url)}catch{}run()};
}
if(find("#lookup"))setupLookup();

function dashboard() {
  const records=all(".activity-record"), map=find("#heatmap"), year=find("#activity-year"), links=find("#activity-links"), detail=find("#activity-detail");
  const since=find("[data-since]"), today=new Date(new Date().toLocaleString("en-US",{timeZone:"Asia/Shanghai"}));
  since.textContent=String(Math.max(1,1+Math.floor((Date.UTC(today.getFullYear(),today.getMonth(),today.getDate())-Date.parse(since.dataset.since))/86400000)));
  function bars(root,names,counts) {
    root.replaceChildren(); const max=Math.max(1,...counts);
    names.forEach((name,i)=>{const p=document.createElement("p"),meter=document.createElement("meter"); meter.max=max;meter.value=counts[i];p.append(name+" ",meter," "+counts[i]);root.append(p)});
  }
  function draw(){
    map.replaceChildren();links.replaceChildren();detail.textContent="有颜色的日期可以展开阅读。";
    const picker = find("#published-day");
    picker.replaceChildren();
    const y=Number(year.value)||today.getFullYear(), days=new Map(),week=Array(7).fill(0),hours=Array(24).fill(0);
    for(const a of records.filter(a=>a.dataset.day.startsWith(String(y)))){
      const day=a.dataset.day; if(!days.has(day)) days.set(day,[]);days.get(day).push(a);
      week[(new Date(day).getUTCDay()+6)%7]++;
      if(a.dataset.hour!=="00:00:00")hours[Number(a.dataset.hour.slice(0,2))]++;
    }
    for(let i=0;i<(new Date(Date.UTC(y,0,1)).getUTCDay()+6)%7;i++)map.append(document.createElement("i"));
    for(let t=Date.UTC(y,0,1);t<Date.UTC(y+1,0,1);t+=86400000){
      const day=new Date(t).toISOString().slice(0,10), matches=days.get(day)||[], cell=document.createElement(matches.length?"button":"i");
      cell.title=day+" · "+matches.length+" 篇";
      cell.dataset.month = String(new Date(t).getUTCMonth() + 1);
      if (matches.length) {
        cell.setAttribute("aria-label", cell.title);
        cell.dataset.level = String(Math.min(3, matches.length));
        cell.dataset.day = day;
        picker.add(new Option(cell.title, day));
        cell.onclick = () => {
          picker.value = day;
          detail.textContent = cell.title;
          links.replaceChildren(...matches.map(a => {
            const copy = a.cloneNode(true);
            copy.removeAttribute("class");
            copy.hidden = false;
            return copy;
          }));
          for (const button of map.querySelectorAll("[aria-pressed=true]")) button.removeAttribute("aria-pressed");
          cell.setAttribute("aria-pressed", "true");
        };
      }
      map.append(cell);
    }
    const activeDays = all("button",map);
    const latest = activeDays.at(-1);
    function selectDay(cell) {
      map.scrollLeft += cell.getBoundingClientRect().left - map.getBoundingClientRect().left - map.clientWidth / 2;
      cell.click();
    }
    picker.disabled = !latest;
    function showMonths() {
      const cells = map.children;
      const pitch = cells[0].getBoundingClientRect().width + parseFloat(getComputedStyle(map).columnGap);
      if (pitch <= 0) return;
      const first = Math.max(0, Math.floor(map.scrollLeft / pitch)) * 7;
      const last = Math.min(cells.length - 1, Math.ceil((map.scrollLeft + map.clientWidth) / pitch) * 7 - 1);
      const from = cells[first]?.dataset.month || "1", to = cells[last].dataset.month;
      find("#calendar-range").textContent = y + " 年 · " + from + " 月" + (to === from ? "" : " 至 " + to + " 月");
    }
    map.onscroll = showMonths;
    if (latest) selectDay(latest);
    showMonths();
    picker.onchange = () => selectDay(activeDays[picker.selectedIndex]);
    bars(find("#week-bars"),Array.from("一二三四五六日").map(x=>"周"+x),week);
    if(hours.some(Boolean))bars(find("#hour-bars"),hours.map((_,i)=>i+" 时"),hours);
    else find("#hour-bars").textContent="这一年的文章只记录了日期。";
  }
  year.onchange=draw;draw();
}
if(find("#heatmap"))dashboard();

const desk=find(".desk");
if(desk){
  const title=desk.elements.title,body=desk.elements.body,category=desk.elements.category,out=desk.querySelector("output"),key="bloom-writer-draft";
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved){title.value=saved.title;body.value=saved.body;category.value=saved.category}}catch{}
  desk.oninput=()=>{try{localStorage.setItem(key,JSON.stringify({title:title.value,body:body.value,category:category.value}));out.textContent="草稿已存到此浏览器。"}catch{out.textContent="可导出文件保存草稿。"}};
  find("#clear-draft").onclick=()=>{if(confirm("清空这台设备上的草稿？")){desk.reset();try{localStorage.removeItem(key)}catch{}out.textContent="草稿已清空。"}};
  desk.onsubmit=e=>{e.preventDefault();const date=new Date().toLocaleDateString("sv-SE",{timeZone:"Asia/Shanghai"});const front={title:title.value,date,category:category.value};
    const blob=new Blob([JSON.stringify(front,null,2)+"\n\n"+body.value+"\n"],{type:"text/markdown;charset=utf-8"});
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=date+"-"+title.value.replace(/[^\p{L}\p{N}-]/gu,"-").slice(0,70)+".md";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);out.textContent="手记已导出。"};
}
