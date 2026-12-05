/* Small local-only cart. Checkout remains an inquiry until a payment provider is connected. */
(function () {
	const key = 'adgems-cart';
	const read = () => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (_) { return []; } };
	const write = (items) => { localStorage.setItem(key, JSON.stringify(items)); window.dispatchEvent(new CustomEvent('adgems:cart')); };
	window.AdGemsCart = {
		all: read,
		count: () => read().reduce((n, item) => n + item.quantity, 0),
		add(sku) { const items = read(); const found = items.find((item) => item.sku === sku); found ? found.quantity++ : items.push({ sku, quantity: 1 }); write(items); },
		set(sku, quantity) { write(read().map((item) => item.sku === sku ? { ...item, quantity: Math.max(1, Number(quantity) || 1) } : item)); },
		remove(sku) { write(read().filter((item) => item.sku !== sku)); },
		clear() { write([]); }
	};
})();
