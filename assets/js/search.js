// AdGems — search.js
/* Keep URL search links shareable and keyboard friendly. */
window.AdGemsSearch = { url(query) { return `shop.html?q=${encodeURIComponent(query || '')}`; } };
