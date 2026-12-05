/* Wishlist persists in this browser only. */
(function () {
	const key = 'adgems-wishlist';
	const read = () => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) { return []; } };
	const write = (items) => { localStorage.setItem(key, JSON.stringify(items)); window.dispatchEvent(new CustomEvent('adgems:wishlist')); };
	window.AdGemsWishlist = { all: read, has: (sku) => read().includes(sku), toggle(sku) { const items = read(); write(items.includes(sku) ? items.filter((id) => id !== sku) : [...items, sku]); }, remove(sku) { write(read().filter((id) => id !== sku)); } };
})();
