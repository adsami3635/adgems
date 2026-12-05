// AdGems — forms.js
/* WhatsApp inquiry URL helper; no customer form data is stored by this site. */
window.AdGemsForms = {
	whatsappUrl(message) {
		const phone = '923401073635';
		return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
	}
};
