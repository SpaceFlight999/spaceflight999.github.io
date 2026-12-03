"use strict";
const pageBar = document.querySelector("#archive-pages");
if (pageBar) {
  const rows = all(".archive-row"), groups = all(".archive-group");
  const pageSize = 10, params = new URL(location.href).searchParams;
  let category = params.get("category") || "", page = Number(params.get("page")) || 1;
  const categories = all("button", filters).map(b=>b.dataset.category);
  if (!categories.includes(category)) category = "";
  function show(save) {
    const matches = rows.filter(row=>!category || row.dataset.category === category);
    const last = Math.max(1, Math.ceil(matches.length/pageSize));
    page = Math.max(1, Math.min(last, Math.trunc(page)||1));
    rows.forEach(row=>row.hidden=true);
    for(const row of matches.slice((page-1)*pageSize,page*pageSize))row.hidden=false;
    for(const group of groups)group.hidden=!find(".archive-row:not([hidden])",group);
    for(const button of filters.children)button.setAttribute("aria-pressed",String(button.dataset.category===category));
    find("#archive-count").textContent=matches.length+" 篇";
    pageBar.hidden=last===1; pageBar.elements.page.max=last;pageBar.elements.page.value=page;
    pageBar.elements.prev.disabled=page===1;pageBar.elements.next.disabled=page===last;
    pageBar.querySelector("output").textContent="共 "+last+" 页";
    if(save){const url=new URL(location.href);if(category)url.searchParams.set("category",category);else url.searchParams.delete("category");if(page>1)url.searchParams.set("page",page);else url.searchParams.delete("page");try{history.replaceState(null,"",url)}catch{}}
  }
  filters.onclick=e=>{const button=e.target.closest("button");if(button){category=button.dataset.category;page=1;show(true)}};
  pageBar.elements.prev.onclick=()=>{page--;show(true)};
  pageBar.elements.next.onclick=()=>{page++;show(true)};
  pageBar.onsubmit=e=>{e.preventDefault();page=Number(pageBar.elements.page.value);show(true)};
  show(false);
}
