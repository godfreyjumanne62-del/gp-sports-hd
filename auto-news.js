(() => {
  const host = document.getElementById("gp-auto-news");
  if (!host) return;

  const escapeHTML = value => String(value || "").replace(/[&<>"']/g, c => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[c]));

  fetch("./news.json?t=" + Date.now())
    .then(response => {
      if (!response.ok) throw new Error("News feed is not ready yet");
      return response.json();
    })
    .then(data => {
      const articles = Array.isArray(data.articles) ? data.articles : [];
      if (!articles.length) {
        host.innerHTML = '<p class="gp-news-empty">No headlines have been collected yet. The automatic update will run shortly.</p>';
        return;
      }

      const updated = data.updatedAt
        ? new Date(data.updatedAt).toLocaleString()
        : "Recently";

      host.innerHTML =
        '<div class="gp-news-updated">UPDATED: ' + escapeHTML(updated) + '</div>' +
        '<div class="gp-news-grid">' +
        articles.map(item => {
          const date = item.published ? new Date(item.published).toLocaleDateString() : "";
          const safeLink = /^https?:\/\//i.test(item.link || "") ? item.link : "#";
          return '<article class="gp-news-card">' +
            '<div class="category">' + escapeHTML(item.category) + '</div>' +
            '<h3>' + escapeHTML(item.title) + '</h3>' +
            '<p>' + escapeHTML(item.description || "Open the original report for the full story.") + '</p>' +
            '<div class="gp-news-meta">' + escapeHTML(item.source) +
            (date ? " · " + escapeHTML(date) : "") + '</div>' +
            '<a class="read" href="' + escapeHTML(safeLink) +
            '" target="_blank" rel="noopener noreferrer">READ ORIGINAL REPORT →</a>' +
            '</article>';
        }).join("") +
        '</div>';
    })
    .catch(error => {
      console.warn("GP SPORTS HD automatic news:", error);
      host.innerHTML = '<p class="gp-news-empty">Automatic news feed is waiting for its first successful update.</p>';
    });
})();
