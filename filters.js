// AdGems — filters.js
/* Catalogue filter helpers. */
window.AdGemsFilters = {
	apply(products, { category = '', query = '', sort = 'featured' } = {}) {
		const needle = query.trim().toLowerCase();
		const result = products.filter((p) => (!category || p.category === category) && (!needle || `${p.name} ${p.category} ${p.color} ${p.locality}`.toLowerCase().includes(needle)));
		if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
		return result;
	}
};
