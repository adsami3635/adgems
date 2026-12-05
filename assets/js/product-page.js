// AdGems — product-page.js
/* Product detail helpers. */
window.AdGemsProductPage = {
	find(sku, products = window.AdGemsProducts || []) { return products.find((product) => product.sku === sku) || products[0]; },
	whatsappMessage(product) { return `Hello AdGems, I would like details about ${product.name} (${product.sku}). Please share current availability, price, specifications and a video.`; }
};
