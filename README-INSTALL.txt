GP SPORTS HD PWA files

Upload these files/folders to the ROOT of your GitHub repository (same level as index.html):
- manifest.webmanifest
- service-worker.js
- icons/ (folder containing icon-192.png and icon-512.png)

Then add the following inside <head> in index.html:
<link rel="manifest" href="/gp-sports-hd/manifest.webmanifest">
<meta name="theme-color" content="#071a2f">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<link rel="apple-touch-icon" href="/gp-sports-hd/icons/icon-192.png">

Then add this immediately before </body>:
<script>
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/gp-sports-hd/service-worker.js")
      .catch(error => console.log("Service worker registration failed:", error));
  });
}
</script>

After committing, open the website on Android Chrome, tap the three-dot menu, then choose "Install app" or "Add to Home screen".
