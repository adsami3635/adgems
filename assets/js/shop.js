// AdGems — shop.js
/* Storefront listing helpers. */
window.AdGemsShop = { categoryName(slug) { return (slug || '').split('-').map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(' '); } };
