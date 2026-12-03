"use strict";
(() => {
  const catalog = document.querySelector("#repositories");
  const list = catalog.querySelector("ul");
  const button = catalog.querySelector("button");
  const field = catalog.querySelector("input");
  const status = catalog.querySelector(".repo-status");
  const profile = new URL(catalog.dataset.profile);
  const owner = profile.pathname.split("/").filter(Boolean)[0];
  const cacheKey = "bloom:repos:" + owner;
  let source = "随站收录", loading = false;

  function filter() {
    const term = field.value.trim().toLowerCase();
    let total = 0;
    for (const row of list.children) {
      row.hidden = !row.textContent.toLowerCase().includes(term);
      if (!row.hidden) total++;
    }
    status.textContent = source + " · " + (total ? total + " 个公开仓库" : "没有匹配的仓库");
  }
  function draw(items) {
    const rows = [];
    for (const repo of items) {
      if (typeof repo.name !== "string" || !/^[\w.-]+$/.test(repo.name)) continue;
      const row = document.createElement("li");
      const link = document.createElement("a");
      link.href = profile.origin + "/" + encodeURIComponent(owner) + "/" + encodeURIComponent(repo.name);
      link.textContent = repo.name;
      const details = document.createElement("small");
      details.textContent = [repo.language, repo.updated, repo.fork && "Fork"].filter(Boolean).join(" · ");
      row.append(link, details);
      rows.push(row);
    }
    list.replaceChildren(...rows);
    filter();
  }
  async function refresh() {
    if (loading) return;
    loading = true;
    button.disabled = true;
    status.textContent = "正在读取 GitHub 的公开仓库…";
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const entries = new Map();
      let page = 1;
      for (;;) {
        const url = new URL("https://api.github.com/users/" + encodeURIComponent(owner) + "/repos");
        url.search = new URLSearchParams({type:"owner", sort:"pushed", per_page:"100", page:String(page++)});
        const response = await fetch(url, {credentials:"omit", referrerPolicy:"no-referrer", signal:controller.signal});
        if (!response.ok) {
          const limited = response.status === 429 || (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0");
          throw new Error(limited ? "rate-limit" : String(response.status));
        }
        const batch = await response.json();
        for (const repo of batch) {
          if (!repo.private && repo.owner?.login.toLowerCase() === owner.toLowerCase()) {
            entries.set(repo.id, {name:repo.name, language:repo.language, updated:(repo.pushed_at || "").slice(0,10), fork:repo.fork});
          }
        }
        if (batch.length < 100) break;
      }
      const items = [...entries.values()];
      source = "已从 GitHub 更新";
      draw(items);
      try { sessionStorage.setItem(cacheKey, JSON.stringify({time:Date.now(),items})); } catch {}
    } catch (error) {
      source = error.message === "rate-limit" ? "GitHub 暂时限制了读取次数，显示已有目录" : "暂时无法连接 GitHub，显示已有目录";
      filter();
    } finally {
      clearTimeout(timer);
      loading = false;
      button.disabled = false;
    }
  }
  field.oninput = filter;
  button.onclick = refresh;
  try {
    const cache = JSON.parse(sessionStorage.getItem(cacheKey));
    if (cache && Array.isArray(cache.items) && Date.now() - cache.time < 600000) {
      source = "最近从 GitHub 读取";
      draw(cache.items);
      return;
    }
  } catch {}
  filter();
  if (location.protocol !== "file:") refresh();
})();
