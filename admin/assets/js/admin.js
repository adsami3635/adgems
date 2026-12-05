/* Studio preview helpers only. Do not treat browser-side code as authentication or storage. */
(function () {
	const links = Array.from(document.querySelectorAll('.admin-side a'));
	links.forEach((link) => {
		if (new URL(link.href, window.location.href).pathname === window.location.pathname) {
			link.setAttribute('aria-current', 'page');
		}
	});
	window.AdGemsAdminPreview = {
		isProductionReady: false,
		notice: 'This static preview has no authentication, database, payments or customer records.'
	};
})();
