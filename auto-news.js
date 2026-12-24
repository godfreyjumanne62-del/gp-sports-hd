(() => {
  const host = document.getElementById("gp-auto-news");
  if (!host) return;
  const escapeHTML = value => String(value || "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));
  fetch("./news.json? t=" + Date.now()).then(r => {
    if (!r.ok) throw new Error("News feed is not ready yet");
    return r.json();
  }).then(data => {
    const articles = Array.isArray(data.articles) ? data.articles : [];
    if (!articles.length) {
      host.innerHTML = '<p class="gp-news-empty">Automatic news is being prepared. Check back soon.</p>';
      return;
    }
    host.innerHTML = '<div class="gp-news-updated">UPDATED: ' +
      escapeHTML(data.updatedAt ? new Date(data.updatedAt).toLocaleString() : "Recently") +
      '</div><div class="gp-news-grid">' + articles.map(item => {
        const date = item.published ? new Date(item.published).toLocaleDateString() : "";
        return '<article class="gp-news-card"><div class="category">' + escapeHTML(item.category) +
          '</div><h3>' + escapeHTML(item.title) + '</h3><p>' + escapeHTML(item.description || "Open the original report for the full story.") +
          '</p><div class="gp-news-meta">' + escapeHTML(item.source) + (date ? " · " + escapeHTML(date) : "") +
          '</div><a class="read" href="' + escapeHTML(item.link) + '" target="_blank" rel="noopener noreferrer">READ ORIGINAL REPORT →</a></article>';
      }).join("") + '</div>';
  }).catch(() => {
    host.innerHTML = '<p class="gp-news-empty">Automatic news will appear here after the first scheduled update.</p>';
  });
})();