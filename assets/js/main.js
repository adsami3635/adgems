/* AdGems static storefront. Orders, payments and admin access require a connected backend. */
(function () {
	'use strict';

	let products = window.AdGemsProducts || [];
	let productsLive = false; /* true once real Firestore catalogue arrives; hero never shows sample stones */
	const phone = '923401073635';
	const url = new URL(window.location.href);
	const pathname = decodeURIComponent(url.pathname);
	const segments = pathname.split('/').filter(Boolean);
	const file = (segments[segments.length - 1] || 'index.html').toLowerCase();
	const folder = segments.length > 1 ? segments[segments.length - 2].toLowerCase() : '';
	const base = ['categories', 'admin', 'pages', 'blog'].includes(folder) ? '../' : '';
	const categorySlug = folder === 'categories' ? file.replace(/\.html$/, '') : '';
	const isAdmin = folder === 'admin';
	const $ = (selector, root = document) => root.querySelector(selector);
	const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
	const titleCase = (value) => (value || '').split('-').map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
	const href = (path) => `${base}${path}`;
	const wa = (message) => `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
	const productBySku = (sku) => { if (!sku) return null; const want = String(sku).trim().toLowerCase(); return products.find((item) => String(item.sku || '').trim().toLowerCase() === want) || null; };
	const priceValue = (product) => { const raw = product?.priceUSD ?? product?.price; const n = typeof raw === 'number' ? raw : Number(String(raw ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) && n > 0 ? n : null; };
	const priceLabel = (product, fallback = 'Price on request') => { const n = priceValue(product); return n ? `$${n.toLocaleString('en-US', { maximumFractionDigits: Number.isInteger(n) ? 0 : 2 })}` : fallback; };
	const weightLabel = (item) => item?.weightCt ? `${item.weightCt} ct` : (item?.weight ? String(item.weight) : 'Please enquire');
	const storageRead = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch (_) { return fallback; } };
	const cart = window.AdGemsCart || (window.AdGemsCart = {
		all: () => storageRead('adgems-cart', []),
		count: () => storageRead('adgems-cart', []).reduce((total, item) => total + item.quantity, 0),
		add(sku) { const items = storageRead('adgems-cart', []); const found = items.find((item) => item.sku === sku); found ? found.quantity++ : items.push({ sku, quantity: 1 }); localStorage.setItem('adgems-cart', JSON.stringify(items)); },
		set(sku, quantity) { localStorage.setItem('adgems-cart', JSON.stringify(storageRead('adgems-cart', []).map((item) => item.sku === sku ? { ...item, quantity: Math.max(1, Number(quantity) || 1) } : item))); },
		remove(sku) { localStorage.setItem('adgems-cart', JSON.stringify(storageRead('adgems-cart', []).filter((item) => item.sku !== sku))); },
		clear() { localStorage.removeItem('adgems-cart'); }
	});
	const wishlist = window.AdGemsWishlist || (window.AdGemsWishlist = {
		all: () => storageRead('adgems-wishlist', []),
		has: (sku) => storageRead('adgems-wishlist', []).includes(sku),
		toggle(sku) { const items = storageRead('adgems-wishlist', []); localStorage.setItem('adgems-wishlist', JSON.stringify(items.includes(sku) ? items.filter((id) => id !== sku) : [...items, sku])); }
	});
	const applyFilters = (items, category, query, sort) => {
		const needle = (query || '').trim().toLowerCase();
		const result = items.filter((item) => (!category || item.category === category) && (!needle || `${item.name} ${item.category} ${item.color} ${item.locality}`.toLowerCase().includes(needle)));
		if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name));
		return result;
	};

	const categories = [
		['tourmaline', 'Tourmaline', 'Vivid color, remarkable variety'], ['aquamarine', 'Aquamarine', 'Clear, ocean-inspired blues'],
		['sapphire', 'Sapphire', 'A timeless collector classic'], ['emerald', 'Emerald', 'Rich green, naturally captivating'],
		['garnet', 'Garnet', 'A family of beautiful reds'], ['spinel', 'Spinel', 'Brilliant color and character'],
		['topaz', 'Topaz', 'Bright, luminous gemstones'], ['quartz', 'Quartz', 'Crystals and natural forms'],
		['kunzite', 'Kunzite', 'Soft lilac and rose hues'], ['morganite', 'Morganite', 'Delicate blush tones'],
		['peridot', 'Peridot', 'Fresh, lively green'], ['zircon', 'Zircon', 'Natural brilliance and fire'],
		['rough-stones', 'Rough stones', 'For makers and collectors'], ['minerals', 'Minerals', 'Natural treasures to explore'],
		['jewelry', 'Gemstone jewellery', 'Personal pieces, made with care']
	];

	const css = document.createElement('link');
	css.rel = 'stylesheet';
	css.href = href('assets/css/main.css');
	document.head.appendChild(css);
	const responsiveCss = document.createElement('link');
	responsiveCss.rel = 'stylesheet';
	responsiveCss.href = href('assets/css/responsive.css');
	document.head.appendChild(responsiveCss);
	const favicon = document.createElement('link');
	favicon.rel = 'icon'; favicon.type = 'image/png'; favicon.href = href('assets/img/favicon.png');
	document.head.appendChild(favicon);
	if (isAdmin) {
		const adminCss = document.createElement('link');
		adminCss.rel = 'stylesheet';
		adminCss.href = href('admin/assets/css/admin.css');
		document.head.appendChild(adminCss);
	}

	function header() {
		const nav = isAdmin
			? `<a href="${href('admin/index.html')}">Overview</a><a href="${href('admin/products-list.html')}">Catalogue</a><a href="${href('admin/add-product.html')}">Add product</a><a href="${href('admin/orders.html')}">Orders</a><a href="${href('admin/inquiries.html')}">Inquiries</a><a href="${href('admin/settings.html')}">Settings</a>`
			: `<a href="${href('index.html')}">Home</a><a href="${href('shop.html')}">Gemstones</a><a href="${href('birthstones.html')}">Birthstones</a><a href="${href('about.html')}">Our story</a><a href="${href('blog.html')}">Journal</a><a href="${href('contact.html')}">Contact</a>`;
		return `<div class="announcement">Thoughtfully sourced gemstones · Personal service, worldwide</div>
			<header class="site-header"><div class="header-inner">
				<button class="menu-toggle" aria-label="Open menu" aria-expanded="false">☰</button>
				<a class="brand" href="${href('index.html')}" aria-label="AdGems home"><img class="brand-logo" src="${href('assets/img/logo.jpg')}" alt="AD Gemz logo" width="48" height="48"><span>AD<span class="brand-light">GEMS</span><small>GEMSTONES · OBJECTS · STORIES</small></span></a>
				<nav class="main-nav" aria-label="Main navigation">${nav}</nav>
				<div class="header-actions">${!isAdmin ? `<a class="icon-link" href="${href('wishlist.html')}" aria-label="Wishlist">♡ <span class="count" data-wishlist-count>0</span></a><a class="icon-link bag-link" href="${href('cart.html')}" aria-label="Inquiry bag">Bag <span class="count" data-cart-count>0</span></a>` : `<a class="button button-small" href="${href('index.html')}">View storefront ↗</a>`}</div>
			</div></header>`;
	}

	function footer() {
		const col = (title, links) => `<div class="footer-col"><h3>${title}</h3>${links.map(([label, path]) => `<a href="${href(path)}">${label}</a>`).join('')}</div>`;
		const social = (label, url, svg) => `<a class="footer-social" href="${url}" target="_blank" rel="noopener" aria-label="${label}" title="${label}">${svg}</a>`;
		return `<footer class="site-footer"><div class="footer-main">
			${col('Information', [['About Us', 'about.html'], ['FAQs', 'pages/faq.html'], ['Reviews', 'index.html#reviews'], ['Blog', 'blog.html'], ['Birthstone Guide', 'birthstones.html'], ['Custom Orders', 'custom-order.html']])}
			${col('Support', [['How to Order', 'pages/how-to-order.html'], ['Payment Information', 'pages/payment-information.html'], ['Returns & Refund', 'pages/refund-returns.html'], ['Shipping Policy', 'pages/shipping-policy.html'], ['Terms of Service', 'pages/terms.html'], ['Privacy Policy', 'pages/privacy-policy.html']])}
			${col('Shopping', [['My Account', 'order-status.html'], ['Order Status', 'order-status.html'], ['Wishlist', 'wishlist.html'], ['Shopping Cart', 'cart.html'], ['Checkout', 'checkout.html'], ['Contact Us', 'contact.html']])}
			<div class="footer-col footer-subscribe"><h3>Subscribe</h3><p class="footer-note">Subscribe to our newsletter and get new stones, exclusive offers & updates.</p>
				<form class="subscribe-form" data-subscribe-form><label class="sr-only" for="subscribe-email">Email address</label><input id="subscribe-email" name="email" type="email" required placeholder="Enter Your Email Address" autocomplete="email"><button type="submit">Join</button></form>
				<div class="subscribe-feedback" aria-live="polite"></div>
				<p class="footer-stay">Stay Connected With Us</p>
				<div class="footer-socials">
					${social('Facebook — AdGems.pk', 'https://www.facebook.com/AdGems.pk', '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5z"/></svg>')}
					${social('Instagram — @gemsandmineralsonly', 'https://www.instagram.com/gemsandmineralsonly/', '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 8.2A3.8 3.8 0 1 0 12 15.8 3.8 3.8 0 0 0 12 8.2zm0 6.2a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8zM17.4 4H6.6A2.6 2.6 0 0 0 4 6.6v10.8A2.6 2.6 0 0 0 6.6 20h10.8a2.6 2.6 0 0 0 2.6-2.6V6.6A2.6 2.6 0 0 0 17.4 4zm1.2 13.4a1.2 1.2 0 0 1-1.2 1.2H6.6a1.2 1.2 0 0 1-1.2-1.2V6.6a1.2 1.2 0 0 1 1.2-1.2h10.8a1.2 1.2 0 0 1 1.2 1.2v10.8zM17.2 6a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>')}
					${social('Instagram — @adgemz', 'https://www.instagram.com/adgemz/', '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 8.2A3.8 3.8 0 1 0 12 15.8 3.8 3.8 0 0 0 12 8.2zm0 6.2a2.4 2.4 0 1 1 0-4.8 2.4 2.4 0 0 1 0 4.8zM17.4 4H6.6A2.6 2.6 0 0 0 4 6.6v10.8A2.6 2.6 0 0 0 6.6 20h10.8a2.6 2.6 0 0 0 2.6-2.6V6.6A2.6 2.6 0 0 0 17.4 4zm1.2 13.4a1.2 1.2 0 0 1-1.2 1.2H6.6a1.2 1.2 0 0 1-1.2-1.2V6.6a1.2 1.2 0 0 1 1.2-1.2h10.8a1.2 1.2 0 0 1 1.2 1.2v10.8zM17.2 6a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>')}
					${social('YouTube — @AdSamiGems', 'https://www.youtube.com/@AdSamiGems', '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.3 5 12 5 12 5s-6.3 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8c1.5.4 7.8.4 7.8.4s6.3 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15.2V8.8L15.5 12 10 15.2z"/></svg>')}
					${social('TikTok — @samgemspk', 'https://www.tiktok.com/@samgemspk', '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M16.6 3c.4 2 1.8 3.6 3.9 3.9v3c-1.5 0-2.9-.5-3.9-1.3v6.6c0 3.4-2.4 5.8-5.6 5.8A5.5 5.5 0 0 1 5.4 15c0-3.2 2.6-5.7 6-5.5v3.1c-1.6-.3-3 .9-3 2.4 0 1.4 1.1 2.5 2.5 2.5 1.5 0 2.6-1.1 2.6-2.9V3h3.1z"/></svg>')}
					<a class="footer-social footer-social-etsy" href="https://www.etsy.com/shop/AbgemspkShop" target="_blank" rel="noopener" aria-label="Etsy — AbgemspkShop" title="Etsy — AbgemspkShop">Etsy</a>
					${social('WhatsApp — AD Gemz', wa('Hello AD Gemz, I have a gemstone inquiry.'), '<svg viewBox="0 0 24 24" width="17" height="17" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.2c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.4-.7-2.9-1.2-4.7-4.1-4.9-4.3-.1-.2-1.1-1.5-1.1-2.9s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .6l-.4.6-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.4 1.8 2.2 1.2 1.1 2.3 1.5 2.6 1.6.3.1.5.1.7-.1l1-1.2c.2-.3.4-.2.7-.1l2.1 1c.3.2.5.3.6.4 0 .1 0 .7-.2 1.3z"/></svg>')}
				</div></div>
			<div class="footer-col footer-address"><h3>Address</h3>
				<a class="brand brand-footer" href="${href('index.html')}"><img class="brand-logo" src="${href('assets/img/logo.jpg')}" alt="AD Gemz logo" width="44" height="44"><span>AD GEMZ<small>NATURAL GEMSTONES</small></span></a>
				<address>Namak Mandi, Peshawar,<br>Khyber Pakhtunkhwa, Pakistan</address>
				<a class="footer-wa" href="${wa('Hello AD Gemz, I have a gemstone inquiry.')}" target="_blank" rel="noopener">WhatsApp: +92 340 1073635</a>
				<a href="${href('contact.html')}">Contact Us</a></div>
			</div>
			<div class="footer-bottom"><span>© ${new Date().getFullYear()} AD Gemz. All rights reserved.</span><span><a href="${href('pages/privacy-policy.html')}">Privacy</a><a href="${href('pages/terms.html')}">Terms</a><a href="${href('admin/index.html')}">Studio</a></span><span>Prices and availability confirmed by inquiry · USD</span></div></footer>
			<a class="whatsapp-float" href="${wa('Hello AD Gemz, I have a gemstone inquiry.')}" aria-label="Chat on WhatsApp"><svg viewBox="0 0 32 32" width="27" height="27" fill="#fff" aria-hidden="true"><path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.6.8 5.1 2.4 7.2L4.9 28l6-1.5c1.6.9 3.3 1.3 5.1 1.3 6.6 0 12-5.3 12-11.9S22.6 3 16 3zm0 21.8c-1.7 0-3.3-.5-4.7-1.3l-.3-.2-3.5.9.9-3.4-.2-.3c-1-1.5-1.5-3.2-1.5-5C6.7 10.6 10.9 6.5 16 6.5s9.3 4.1 9.3 9.2-4.2 9.1-9.3 9.1zm5.1-6.9c-.3-.1-1.7-.8-1.9-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.2-1.4-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4z"/></svg></a><div class="toast" role="status" aria-live="polite"></div>`;
	}

	function card(product, index = 0) {
		const saved = wishlist && wishlist.has(product.sku);
		return `<article class="product-card" style="--card-index:${index % 4}"><a class="product-image" href="${href(`product.html?sku=${encodeURIComponent(product.sku)}`)}"><img src="${esc(product.images[0])}" alt="${esc(product.name)} gemstone" loading="lazy"><span class="image-label">${esc(product.collection || 'Selected stone')}</span></a><button class="save-button ${saved ? 'is-saved' : ''}" data-wishlist="${esc(product.sku)}" aria-label="${saved ? 'Remove from' : 'Add to'} wishlist">${saved ? '♥' : '♡'}</button><div class="product-info"><div class="product-meta"><span>${esc(titleCase(product.category))}</span><span>Inquiry</span></div><h3><a href="${href(`product.html?sku=${encodeURIComponent(product.sku)}`)}">${esc(product.name)}</a></h3><div class="product-bottom"><span class="price">${priceLabel(product)}</span><button class="quick-add" data-add="${esc(product.sku)}" aria-label="Add ${esc(product.name)} to inquiry bag">+</button></div></div></article>`;
	}

	function grid(items) {
		return items.length ? `<div class="product-grid">${items.map(card).join('')}</div>` : `<div class="empty-state"><span>✧</span><h3>No stones found</h3><p>Try another search or browse the full collection.</p><a class="button" href="${href('shop.html')}">Explore gemstones</a></div>`;
	}

	function sectionHead(kicker, title, copy, link = '') {
		return `<div class="section-heading"><div><span class="eyebrow">${kicker}</span><h2>${title}</h2>${copy ? `<p>${copy}</p>` : ''}</div>${link ? `<a class="text-link" href="${href(link)}">View all ↗</a>` : ''}</div>`;
	}

	function home() {
		const cats = [
			['tourmaline', 'Tourmaline', 'Vivid color, remarkable variety', 'assets/img/hero-tourmaline.jpg'],
			['peridot', 'Peridot', 'Fresh, lively green', 'assets/img/cat-peridot.jpg'],
			['topaz', 'Topaz', 'Bright, luminous stones', 'assets/img/hero-topaz.jpg'],
			['minerals', 'Minerals', 'Natural treasures to explore', 'assets/img/cat-bluish.jpg']
		];
		const arrivals = products.slice(-8).reverse();
		return `<section class="chero" data-claude-hero aria-roledescription="carousel" aria-label="Featured stones" tabindex="0">
			<div class="chero-slides"></div>
			<nav class="chero-ctrl"><button class="chero-prev" aria-label="Previous slide">‹</button><div class="chero-dots"></div><button class="chero-next" aria-label="Next slide">›</button></nav>
		</section>
		<section class="trust-strip"><span>✦ 100% natural stones</span><span>✦ Worldwide shipping</span><span>✦ Personal guidance on WhatsApp</span><span>✦ Peshawar, Pakistan</span></section>
		<section class="section category-section reveal">${sectionHead('FEATURED CATEGORIES', 'A world of color', 'From familiar favorites to intriguing finds, explore by stone type.', 'shop.html')}
			<div class="category-grid category-grid-photo">${cats.map(([slug, name, tagline, img], i) => `<a class="category-tile category-photo" href="${href(`categories/${slug}.html`)}" style="background-image:linear-gradient(0deg,#0d241cd9,transparent 65%),url('${href(img)}')"><span class="category-number">0${i + 1}</span><span class="category-title">${name}</span><span class="category-tagline">${tagline}</span><span class="tile-arrow">↗</span></a>`).join('')}</div>
			<div class="category-more">${categories.filter(([slug]) => !cats.some((c) => c[0] === slug)).map(([slug, name]) => `<a href="${href(`categories/${slug}.html`)}">${name} <span>↗</span></a>`).join('')}</div>
		</section>
		<section class="section collection-section reveal"><div class="section-topline"><span class="eyebrow">NEW ARRIVALS</span><span class="fine-print">Latest stones added to the catalogue</span></div>${sectionHead('', 'Considered, never ordinary', 'The newest pieces in the collection — price confirmed personally for each stone.')} ${grid(arrivals)}<div class="center-action"><a class="button button-outline" href="${href('shop.html')}">Discover all gemstones <span>↗</span></a></div></section>
		<section class="vault-band reveal"><div class="vault-orb">✧</div><div><span class="eyebrow eyebrow-light">THE VAULT</span><h2>For the ones<br>you don't see every day.</h2><p>Rare colors, unusual cuts and remarkable natural pieces. Tell us what you collect — we'll help you find it.</p><a class="button button-gold" href="${href('shop.html?collection=vault')}">Ask about rare finds ↗</a></div><div class="vault-side-note">PERSONAL SOURCING<br>BY REQUEST</div></section>
		<section class="section story-section reveal"><div class="story-visual"><div class="story-image" style="background-image:linear-gradient(145deg,#3b594d40,#553d3350),url('${href('assets/img/cat-pair.jpg')}')"></div><div class="story-quote">“Every gemstone<br>has a <em>world</em><br>within it.”</div></div><div class="story-copy"><span class="eyebrow">A PERSONAL APPROACH</span><h2>More than a beautiful stone.</h2><p>Choosing a gemstone is personal. We make space for the questions that matter — color in daylight, treatment, origin, proportions and the feeling you get when it is yours.</p><p>Our role is to share what we know, show you the details and help you make a confident choice.</p><a class="text-link" href="${href('about.html')}">Get to know AD Gemz ↗</a></div></section>
		<section class="section testimonials-section reveal" id="reviews">${sectionHead('CLIENT WORDS', 'Trust, earned stone by stone', 'Real reviews from our customers will live here. Bought from us? We would love to feature your words.')}
			<div class="testimonial-grid">
				<article class="testimonial-card testimonial-placeholder"><span class="testimonial-mark">“</span><p>Your review could be here — message us after your order and tell us how your stone arrived.</p><b>— AD Gemz customer</b></article>
				<article class="testimonial-card testimonial-placeholder"><span class="testimonial-mark">“</span><p>Collectors and jewellers around the world buy from Peshawar with confidence. Join them.</p><b>— Worldwide shipping</b></article>
				<article class="testimonial-card testimonial-placeholder"><span class="testimonial-mark">“</span><p>Every stone is confirmed with photos and video on WhatsApp before payment. No surprises.</p><b>— Our promise</b></article>
			</div>
		</section>
		<section class="birthstone-band reveal"><div><span class="eyebrow">A LITTLE MEANING, A LOT OF COLOR</span><h2>Find your birthstone.</h2><p>Explore a month-by-month guide to the stones and stories traditionally associated with each birthday.</p><a class="button button-dark" href="${href('birthstones.html')}">Explore the guide ↗</a></div><div class="birthstone-orbit"><span>JAN</span><span>APR</span><span>JUL</span><span>OCT</span><b>✧</b></div></section>
		<section class="section journal-section reveal">${sectionHead('THE GEM JOURNAL', 'A little more to discover', 'Thoughtful notes for curious collectors.', 'blog.html')}<div class="journal-grid"><a href="${href('blog-post.html?article=choosing-a-gemstone')}" class="journal-card journal-photo-one"><span>GUIDE · 5 MIN READ</span><h3>How to choose a gemstone you'll love wearing</h3><b>Read the story ↗</b></a><a href="${href('blog-post.html?article=gemstone-care')}" class="journal-card journal-photo-two"><span>CARE · 4 MIN READ</span><h3>A gentle guide to caring for your gemstones</h3><b>Read the story ↗</b></a><a href="${href('blog-post.html?article=color-and-light')}" class="journal-card journal-photo-three"><span>LEARN · 6 MIN READ</span><h3>Color, light and the beauty of looking closer</h3><b>Read the story ↗</b></a></div></section>
		<section class="follow-band reveal"><span class="eyebrow eyebrow-light">FOLLOW AD GEMZ</span><h2>New stones, every day.</h2><p>Watch each piece in natural light before it reaches the website.</p><div class="follow-actions"><a class="button button-gold" href="https://www.instagram.com/gemsandmineralsonly/" target="_blank" rel="noopener">Instagram ↗</a><a class="button button-ghost" href="https://www.instagram.com/adgemz/" target="_blank" rel="noopener">@adgemz ↗</a><a class="button button-ghost" href="${wa('Hello AD Gemz, I have a gemstone inquiry.')}" target="_blank" rel="noopener">WhatsApp ↗</a></div></section>
		<section class="closing-cta"><span class="eyebrow eyebrow-light">LET'S FIND YOUR STONE</span><h2>Have something<br>specific in mind?</h2><p>From one special gem to a custom commission, we're happy to help you explore.</p><a class="button button-gold" href="${href('custom-order.html')}">Start a conversation ↗</a></section>`;
	}

	function initHome() {
		const hero = $('[data-claude-hero]');
		if (hero && window.AdGemsHero) window.AdGemsHero.init(hero, productsLive ? products : []);
		const revealEls = document.querySelectorAll('.reveal');
		if ('IntersectionObserver' in window && revealEls.length) {
			const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); } }), { threshold: 0.12 });
			revealEls.forEach((el) => io.observe(el));
		} else revealEls.forEach((el) => el.classList.add('is-visible'));
	}

	function listing(category = '') {
		const name = category ? titleCase(category) : 'The gemstone collection';
		const filtered = applyFilters(products, category, url.searchParams.get('q') || '');
		return `<section class="page-hero page-hero-plain"><div class="breadcrumbs"><a href="${href('index.html')}">Home</a><span>/</span><a href="${href('shop.html')}">Gemstones</a>${category ? `<span>/</span><span>${esc(name)}</span>` : ''}</div><span class="eyebrow">THE ADGEMS COLLECTION</span><h1>${esc(name)}</h1><p>Discover the character of each stone. Ask us for current availability, exact specifications and pricing.</p></section><section class="section listing-section"><div class="listing-toolbar"><span data-result-count>${filtered.length} curated stones</span><form class="listing-search" data-list-search><input name="q" type="search" value="${esc(url.searchParams.get('q') || '')}" placeholder="Search gemstones" aria-label="Search gemstones"><button aria-label="Search">⌕</button></form><label class="sort-label">Sort <select data-sort><option value="featured">Featured</option><option value="name">Name A–Z</option></select></label></div><div class="category-pills"><a class="${category ? '' : 'active'}" href="${href('shop.html')}">All stones</a>${categories.slice(0, 9).map(([slug, title]) => `<a class="${category === slug ? 'active' : ''}" href="${href(`categories/${slug}.html`)}">${title}</a>`).join('')}</div><div data-products-grid>${grid(filtered)}</div><div class="catalogue-note"><span>✧</span><div><strong>Every stone is individual.</strong><p>Listings are a catalogue preview. Price, exact specifications, treatment and availability are confirmed directly for each piece.</p></div></div></section>`;
	}

	function productDetail() {
		const sku = url.searchParams.get('sku');
		const item = productBySku(sku);
		if (!item) {
			if (!productsLive) return `<section class="section detail-section"><div class="empty-state"><span>✧</span><h2>Loading this stone…</h2><p>Fetching ${esc(sku || 'the product')} from the catalogue.</p></div></section>`;
			return `<section class="section detail-section"><div class="empty-state"><span>✧</span><h2>Stone not found</h2><p>We could not find ${esc(sku || 'that product')} in the current catalogue. It may have sold or the link may be old.</p><a class="button button-dark" href="${href('shop.html')}">Browse available gemstones</a> <a class="button button-outline" target="_blank" rel="noopener" href="${wa(`Hello AD Gemz, I am looking for ${sku || 'a gemstone'}. Is it still available?`)}">Ask on WhatsApp ↗</a></div></section>`;
		}
		const price = priceValue(item);
		const message = `Hello AD Gemz, I would like to order ${item.name} (${item.sku})${price ? ` listed at ${priceLabel(item)}` : ''}. Please share current availability, specifications and a video.`;
		const img = (item.images && item.images[0]) || '';
		return `<section class="section detail-section"><div class="breadcrumbs"><a href="${href('index.html')}">Home</a><span>/</span><a href="${href('shop.html')}">Gemstones</a><span>/</span><span>${esc(item.name)}</span></div><div class="detail-layout"><div class="detail-gallery"><div class="detail-main-image"><img src="${esc(img)}" alt="${esc(item.name)} gemstone"/><span class="image-label">A closer look</span></div><p class="image-disclaimer">Ask for photographs or video of the exact available stone.</p></div><div class="detail-copy"><span class="eyebrow">${esc(titleCase(item.category))} · ${esc(item.sku)}</span><h1>${esc(item.name)}</h1><div class="detail-price">${priceLabel(item)} <span>${price ? 'USD' : 'USD · confirmed by inquiry'}</span></div><p>${esc(item.description || 'A natural gemstone from AD Gemz, Peshawar. Message us for full details and a video of this exact stone.')}</p><div class="availability"><span class="availability-dot"></span>Availability confirmed personally</div><div class="spec-table"><div><span>Color</span><b>${esc(item.color || 'Details on request')}</b></div><div><span>Cut / form</span><b>${esc(item.shape || item.cut || 'Details on request')}</b></div><div><span>Weight</span><b>${esc(weightLabel(item))}</b></div><div><span>Dimensions</span><b>${esc(item.dimensionMm || 'Details on request')}</b></div><div><span>Treatment</span><b>${esc(item.treatment || 'To be confirmed')}</b></div><div><span>Origin</span><b>${esc(item.locality || item.origin || 'Details on request')}</b></div></div><div class="detail-actions"><a class="button button-dark" target="_blank" rel="noopener" href="${wa(message)}">Order on WhatsApp ↗</a><button class="button button-outline" data-add="${esc(item.sku)}">Add to inquiry bag</button><button class="save-detail" data-wishlist="${esc(item.sku)}">♡ Save to wishlist</button></div><p class="detail-footnote">We confirm the exact stone, price, availability and any supporting reports before an order is placed.</p></div></div></section><section class="section related-section">${sectionHead('MORE TO EXPLORE','You may also like','Every piece has its own character.')} ${grid(products.filter((p) => p.sku !== item.sku).slice(0, 4))}</section>`;
	}

	function cartPage() {
		const entries = (cart?.all() || []).map((entry) => ({ ...entry, product: productBySku(entry.sku) })).filter((entry) => entry.product);
		return `<section class="page-hero page-hero-plain"><div class="breadcrumbs"><a href="${href('index.html')}">Home</a><span>/</span><span>Inquiry bag</span></div><span class="eyebrow">YOUR SELECTION</span><h1>Inquiry bag</h1><p>Save the gemstones you are interested in and ask us to confirm their details.</p></section><section class="section cart-section">${entries.length ? `<div class="cart-layout"><div class="cart-items">${entries.map(({ product, quantity }) => `<article class="cart-item"><img src="${esc(product.images[0])}" alt="${esc(product.name)}"/><div><span class="eyebrow">${esc(product.sku)}</span><h2>${esc(product.name)}</h2><p>Price and current availability confirmed by inquiry</p><div class="quantity-control"><button data-qty="${esc(product.sku)}" data-value="${quantity - 1}" aria-label="Decrease quantity">−</button><span>${quantity}</span><button data-qty="${esc(product.sku)}" data-value="${quantity + 1}" aria-label="Increase quantity">+</button><button class="remove-link" data-remove="${esc(product.sku)}">Remove</button></div></div><span class="price">${priceLabel(product, 'On request')}</span></article>`).join('')}</div><aside class="cart-summary"><span class="eyebrow">NEXT STEP</span><h2>Let's talk details.</h2><p>Gemstone prices vary by the exact piece. We'll confirm availability, specifications and a final quote with you directly.</p><a class="button button-dark button-full" href="${href('checkout.html')}">Send an inquiry ↗</a><a class="text-link" href="${href('shop.html')}">Continue exploring</a></aside></div>` : `<div class="empty-state"><span>♡</span><h2>Your bag is taking a quiet moment.</h2><p>Add a gemstone to your inquiry bag and it will be waiting here.</p><a class="button button-dark" href="${href('shop.html')}">Explore the collection</a></div>`}</section>`;
	}

	function wishlistPage() {
		const saved = (wishlist?.all() || []).map(productBySku).filter(Boolean);
		return `<section class="page-hero page-hero-plain"><div class="breadcrumbs"><a href="${href('index.html')}">Home</a><span>/</span><span>Wishlist</span></div><span class="eyebrow">YOUR SAVED STONES</span><h1>A collection of possibilities.</h1><p>Keep the gemstones that caught your eye close at hand.</p></section><section class="section listing-section">${saved.length ? grid(saved) : `<div class="empty-state"><span>♡</span><h2>Save a stone for later.</h2><p>Your wishlist is stored only in this browser.</p><a class="button button-dark" href="${href('shop.html')}">Browse gemstones</a></div>`}</section>`;
	}

	function formField(label, name, type = 'text', required = true, placeholder = '') {
		const input = type === 'textarea' ? `<textarea name="${name}" rows="4" placeholder="${esc(placeholder)}" ${required ? 'required' : ''}></textarea>` : `<input name="${name}" type="${type}" placeholder="${esc(placeholder)}" ${required ? 'required' : ''}>`;
		return `<label class="form-field"><span>${label}${required ? ' *' : ''}</span>${input}</label>`;
	}

	function inquiryForm(kind = 'contact') {
		const custom = kind === 'custom';
		return `<form class="inquiry-form" data-inquiry-form="${kind}">${formField('Your name', 'name')}${formField('Email address', 'email', 'email')}${formField('WhatsApp / phone', 'phone', 'tel', false)}${custom ? `<div class="form-row">${formField('Gemstone or color', 'stone', 'text', true, 'e.g. teal tourmaline')}${formField('Budget (USD)', 'budget', 'text', false, 'A range is helpful')}</div>` : ''}${formField(custom ? 'Tell us about your idea' : 'How can we help?', 'message', 'textarea', true, custom ? 'Share your design, stone, timeline or inspiration…' : 'Your question or gemstone of interest…')}<button class="button button-dark" type="submit">${custom ? 'Share your brief on WhatsApp ↗' : 'Continue on WhatsApp ↗'}</button><p class="form-note">Your message opens WhatsApp for you to review and send. A copy is also saved for the AdGems team.</p><div class="form-feedback" aria-live="polite"></div></form>`;
	}

	function contentPage(title, kicker, copy, body) {
		return `<section class="page-hero page-hero-plain"><div class="breadcrumbs"><a href="${href('index.html')}">Home</a><span>/</span><span>${esc(title)}</span></div><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${copy}</p></section><section class="section content-section">${body}</section>`;
	}

	function contactPage(custom = false) {
		const title = custom ? 'A gemstone, your way.' : 'Good things begin with a conversation.';
		const kicker = custom ? 'MADE PERSONAL' : 'WE’RE HERE TO HELP';
		const intro = custom
		  ? 'Share a few details about the piece you have in mind. We will help you explore the possibilities.'
		  : 'Ask about a gemstone, request more details or simply say hello. We would love to hear what you are looking for.';
		const message = custom
		  ? 'A stone, a color, a sketch, a feeling—begin wherever you are. There is no need to have every detail figured out.'
		  : 'We can share more photos, discuss gemstone details or help you navigate a custom request.';
		const contactMessage = custom
		  ? 'Hello AdGems, I would like to discuss a custom gemstone order.'
		  : 'Hello AdGems, I have a question.';
		return `<section class="page-hero page-hero-plain"><div class="breadcrumbs"><a href="${href('index.html')}">Home</a><span>/</span><span>${custom ? 'Custom order' : 'Contact'}</span></div><span class="eyebrow">${kicker}</span><h1>${title}</h1><p>${intro}</p></section><section class="section contact-layout"><div class="contact-intro"><span class="eyebrow">PERSONAL SERVICE, ALWAYS</span><h2>${custom ? 'Tell us what you are dreaming of.' : 'Let’s find the right answer.'}</h2><p>${message}</p><a class="contact-method" href="${wa(contactMessage)}"><span><svg viewBox="0 0 32 32" width="27" height="27" fill="#fff" aria-hidden="true"><path d="M16 3C9.4 3 4 8.3 4 14.9c0 2.6.8 5.1 2.4 7.2L4.9 28l6-1.5c1.6.9 3.3 1.3 5.1 1.3 6.6 0 12-5.3 12-11.9S22.6 3 16 3zm0 21.8c-1.7 0-3.3-.5-4.7-1.3l-.3-.2-3.5.9.9-3.4-.2-.3c-1-1.5-1.5-3.2-1.5-5C6.7 10.6 10.9 6.5 16 6.5s9.3 4.1 9.3 9.2-4.2 9.1-9.3 9.1zm5.1-6.9c-.3-.1-1.7-.8-1.9-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.2-1.4-.8-.7-1.4-1.6-1.5-1.9-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5l-.9-2.1c-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.3 5.2 4.6.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.2-.3-.3-.6-.4z"/></svg></span><span><small>WHATSAPP</small><b>+92 340 1073635</b></span><span>↗</span></a><div class="contact-hours"><span class="eyebrow">A NOTE ON AVAILABILITY</span><p>We confirm current stock and response times directly when you get in touch.</p></div></div><div class="form-card">${inquiryForm(custom ? 'custom' : 'contact')}</div></section>`;
	  }

	const infoPages = {
		'faq.html': ['Frequently asked questions', 'A FEW HELPFUL ANSWERS', 'The details that make gemstone shopping feel a little easier.', `<details open><summary>How do I enquire about a gemstone?</summary><p>Open a stone's page and choose “Ask about this stone,” or message us on WhatsApp. Include the SKU so we can identify the piece.</p></details><details><summary>Are the listed gemstones available?</summary><p>This catalogue is a preview. Availability can change; please ask us to confirm the exact stone before making plans.</p></details><details><summary>How do I learn about treatment or origin?</summary><p>These details vary by stone. We will share the information available for the specific piece and clarify when something has not been independently verified.</p></details><details><summary>Do you ship internationally?</summary><p>Shipping options, costs, delivery estimates and any import requirements are confirmed individually before an order is accepted.</p></details><details><summary>Can I request a custom piece?</summary><p>Yes. Send us your stone, color, design and budget preferences through the custom order form to start a conversation.</p></details>`],
		'how-to-order.html': ['How to order', 'A PERSONAL PROCESS', 'A clear, considered way to find the gemstone that is right for you.', `<ol class="steps-list"><li><b>Explore</b><p>Browse the catalogue and save or select the gemstones you are curious about.</p></li><li><b>Ask</b><p>Send us the SKU and ask for current availability, a final price, photos, video and stone-specific details.</p></li><li><b>Review</b><p>We will discuss the exact piece, any available reports, payment method and shipping terms before you decide.</p></li><li><b>Confirm</b><p>An order is only final once both sides have confirmed the written details and payment arrangements directly.</p></li></ol><p class="notice-box">This website is a catalogue and inquiry experience; it does not process payments or place orders online.</p>`],
		'shipping-policy.html': ['Shipping information', 'DELIVERY, THOUGHTFULLY ARRANGED', 'Shipping is discussed and confirmed for each order.', `<p>Before an order is confirmed, we will discuss the destination, available carrier, shipping cost, estimated transit time, tracking and any applicable customs or import charges.</p><h2>Before dispatch</h2><p>Please confirm your delivery details and review the agreed shipment terms. Delivery estimates depend on destination and carrier and are not guarantees.</p><h2>International orders</h2><p>Import duties, local taxes, customs clearance and local regulations may be the recipient’s responsibility. Please check the rules that apply in your location.</p><p class="notice-box">No shipping promise is made by this preview site. Ask us for a written quote for your specific destination.</p>`],
		'payment-information.html': ['Payment information', 'CLEAR TERMS, BEFORE YOU COMMIT', 'Payment options are confirmed directly before an order is accepted.', `<p>AdGems will confirm the available payment method, currency, total price and payment timing with you in writing for each order. Do not send funds until you have verified the order details and recipient.</p><p>This website does not collect card details or process payments. Never share passwords, card security codes or one-time codes in a chat.</p><p class="notice-box">Payment methods and terms must be confirmed with AdGems directly before publishing this page as a final policy.</p>`],
		'refund-returns.html': ['Returns & aftercare', 'BUY WITH CONFIDENCE', 'Please agree the return terms for your exact order before payment.', `<p>Natural gemstones are individual. Before purchase, ask for photographs or video of the exact stone and confirm its characteristics, price, shipping details and return terms in writing.</p><p>Return eligibility, timing, condition requirements and any shipping costs must be agreed directly before the order is placed. Please contact us promptly if there is a concern with an order.</p><p class="notice-box">This is a starter policy page, not legal advice. Replace it with your actual return terms before taking orders.</p>`],
		'privacy-policy.html': ['Privacy notice', 'YOUR INFORMATION, RESPECTED', 'A simple explanation of how this static preview handles information.', `<p>This static website does not submit form entries to a server. Forms open WhatsApp with a message for you to review and send. Cart and wishlist selections may be saved in local storage on your device.</p><p>If you choose to contact us through WhatsApp, that conversation is handled by WhatsApp and subject to its own privacy terms. This preview does not use a payment processor or account system.</p><p>Before launch, update this notice to describe the analytics, hosting, email, cookies and customer-data services actually used by your business, and obtain appropriate legal review.</p>`],
		'terms.html': ['Terms of use', 'A FEW IMPORTANT DETAILS', 'Please review these starter terms with your local legal advisor before launch.', `<p>Catalogue descriptions and images are for discovery and inquiry. Unless explicitly confirmed in writing, they do not guarantee that a specific item is available, nor do they constitute a final offer or appraisal.</p><p>Price, stone identity, measurements, treatment, origin, reports, payment, shipping and return terms must be confirmed for the exact item before an order is accepted.</p><p>Information about gemstones is educational and is not a substitute for an independent gemological report. Applicable consumer rights and laws remain in effect.</p><p class="notice-box">These starter terms require review and customization for your business and jurisdictions.</p>`]
	};

	const articles = {
		'choosing-a-gemstone': ['How to choose a gemstone you’ll love wearing', 'A good choice begins with what draws your eye. Notice the color you return to, the way the stone catches light and whether its shape feels like you.', 'Ask for a video of the exact gemstone in natural light. Confirm dimensions, treatment information and how the stone is intended to be worn. A beautiful stone is even more special when its details are understood.', 'There is no single perfect gemstone—there is the one that feels right to you. Take your time, ask questions and choose with confidence.'],
		'gemstone-care': ['A gentle guide to caring for gemstones', 'Gemstones are wonderfully varied, and so are their care needs. Hardness alone does not determine whether a stone can handle heat, chemicals, ultrasonic cleaning or sudden temperature changes.', 'The safest starting point for many pieces is lukewarm water, a little mild soap and a soft cloth—but some gems and settings need special care. Ask for care guidance specific to your stone and jewellery setting.', 'Remove jewellery before strenuous activity, store pieces separately and avoid household chemicals. When uncertain, consult a qualified jeweller.'],
		'color-and-light': ['Color, light and the beauty of looking closer', 'A gemstone can look different in warm indoor light, cool daylight and shade. That change is part of its character—not necessarily a flaw.', 'When comparing stones, look at them in more than one light source and ask for an unfiltered video. Pay attention to hue, tone, saturation and how evenly the color appears across the stone.', 'The best color is the one you enjoy seeing. Learn the details, then trust your own eye.']
	};

	function blogPage() {
		const items = Object.entries(articles);
		return contentPage('The Gem Journal', 'NOTES FOR THE CURIOUS', 'Short reads on choosing, understanding and caring for gemstones.', `<div class="article-list">${items.map(([slug, article], index) => `<a class="article-row" href="${href(`blog-post.html?article=${slug}`)}"><span>0${index + 1}</span><div><small>${index === 1 ? 'CARE' : index === 2 ? 'LEARN' : 'GUIDE'} · ${4 + index} MIN READ</small><h2>${article[0]}</h2><p>${article[1]}</p></div><b>↗</b></a>`).join('')}</div>`);
	}

	function blogPost() {
		const slug = url.searchParams.get('article') || 'choosing-a-gemstone';
		const article = articles[slug] || articles['choosing-a-gemstone'];
		return contentPage('The Gem Journal', 'A NOTE FROM ADGEMS', 'Thoughtful reading for gemstone lovers.', `<article class="article-body"><a class="text-link" href="${href('blog.html')}">← Back to journal</a><span class="eyebrow">GEM GUIDE</span><h2>${esc(article[0])}</h2>${article.slice(1).map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}<div class="article-end"><span>✧</span><p>Curious about a particular stone? <a href="${href('contact.html')}">Ask us directly ↗</a></p></div></article>`);
	}

	function birthstones() {
		const months = [['January','Garnet','Warm, expressive reds'],['February','Amethyst','Violet, from soft to saturated'],['March','Aquamarine','A fresh, sea-blue palette'],['April','Diamond','A classic symbol of clarity'],['May','Emerald','Lush and captivating green'],['June','Pearl / Alexandrite','Two distinctive traditions'],['July','Ruby','A vivid, confident red'],['August','Peridot','Bright green with a golden glow'],['September','Sapphire','A celebrated blue classic'],['October','Opal / Tourmaline','A month of many colors'],['November','Topaz / Citrine','Golden, sunny hues'],['December','Turquoise / Zircon','Cool blues and brilliant sparkle']];
		return contentPage('A guide to birthstones', 'COLOR WITH A STORY', 'Explore the gemstones traditionally associated with each month. Birthstone traditions vary across cultures and modern lists.', `<div class="birthstone-list">${months.map(([month, stone, text], index) => `<article><span class="month-no">${String(index + 1).padStart(2, '0')}</span><div><span class="eyebrow">${month.toUpperCase()}</span><h2>${stone}</h2><p>${text}</p></div><span class="birthstone-gem">✧</span></article>`).join('')}</div><p class="fine-print">Birthstone associations are cultural traditions and are not scientific or medical claims.</p>`);
	}

	function homeStory() {
		return contentPage('A love of stones, shared personally', 'THE ADGEMS STORY', 'We believe the best gemstone experience begins with curiosity and ends with a choice that feels entirely your own.', `<div class="prose-columns"><div><h2>Look closer.</h2><p>Every natural stone carries a combination of color, form and character that will never be repeated in quite the same way. AdGems is here to make that discovery feel personal, informed and enjoyable.</p></div><div><h2>Ask anything.</h2><p>We believe in clear conversations about what is known, what still needs confirming and what makes each piece distinctive. Our aim is to help you explore—not to rush you.</p></div></div><div class="values-grid"><article><span>01</span><h3>Individual by nature</h3><p>We celebrate the details that make every stone its own.</p></article><article><span>02</span><h3>Personal by choice</h3><p>Real guidance, shaped around what matters to you.</p></article><article><span>03</span><h3>Clear from the start</h3><p>We confirm the particulars before an order is agreed.</p></article></div><div class="center-action"><a class="button button-dark" href="${href('contact.html')}">Start a conversation ↗</a></div>`);
	}

	function exhibitions() {
		return contentPage('Meet AdGems in person', 'SHOWS & EXHIBITIONS', 'Gem shows are a wonderful way to see stones in person. Ask us where we will be next.', `<div class="exhibition-card"><span class="eyebrow">UPCOMING DATES</span><h2>Let's make a plan.</h2><p>Exhibition schedules are updated seasonally. Message us to confirm upcoming shows, availability and appointments.</p><a class="button button-dark" href="${wa('Hello AdGems, could you please share your upcoming exhibition schedule?')}">Ask about upcoming shows ↗</a></div>`);
	}

	function checkout() {
		const lines = (cart?.all() || []).map((entry) => `${productBySku(entry.sku)?.name || entry.sku} (${entry.sku}) × ${entry.quantity}`);
		return `<section class="page-hero page-hero-plain"><div class="breadcrumbs"><a href="${href('index.html')}">Home</a><span>/</span><a href="${href('cart.html')}">Inquiry bag</a><span>/</span><span>Send inquiry</span></div><span class="eyebrow">NO PAYMENT REQUIRED</span><h1>Let's confirm the details.</h1><p>This is an inquiry—not an online payment or confirmed order.</p></section><section class="section checkout-layout"><div class="form-card"><form class="inquiry-form" data-checkout-form>${formField('Your name','name')}${formField('Email address','email','email')}${formField('WhatsApp / phone','phone','tel',false)}${formField('Delivery country','country','text',true,'So we can discuss shipping')}${formField('Anything else we should know?','message','textarea',false,'Questions, preferred contact time…')}<button class="button button-dark" type="submit">Continue on WhatsApp ↗</button><p class="form-note">Your details are placed into a WhatsApp message for you to review, and a copy is saved for the AdGems team.</p><div class="form-feedback" aria-live="polite"></div></form></div><aside class="checkout-aside"><span class="eyebrow">YOUR SELECTION</span>${lines.length ? `<ul>${lines.map((line) => `<li>${esc(line)}</li>`).join('')}</ul>` : '<p>Your inquiry bag is empty. Add a stone before continuing.</p>'}<p class="notice-box">Prices, stone details, shipping and payment are confirmed personally. No payment is collected here.</p></aside></section>`;
	}

	function orderStatus() {
		return contentPage('Order status', 'HERE TO HELP', 'This static catalogue does not have live order tracking. We can help you with an existing inquiry or order directly.', `<div class="exhibition-card"><span class="eyebrow">NEED AN UPDATE?</span><h2>Talk to the AdGems team.</h2><p>Include your name and any reference shared with you when you contact us. Please do not send payment details or security codes in chat.</p><a class="button button-dark" href="${wa('Hello AdGems, I would like an update on my order. My name is: ')}">Ask for an update on WhatsApp ↗</a></div>`);
	}

	function adminPage() {
		const page = file.replace('.html', '');
		const links = [['Overview','index.html'],['Catalogue','products-list.html'],['Add product','add-product.html'],['Orders','orders.html'],['Inquiries','inquiries.html'],['Settings','settings.html']];
		const titles = { index: 'Studio overview', 'products-list': 'Catalogue preview', 'add-product': 'Add a gemstone', orders: 'Orders', inquiries: 'Inquiries', settings: 'Store settings' };
		let panel = '';
		if (page === 'index') panel = `<div class="admin-stats"><article><span>Catalogue preview</span><b>${products.length}</b><small>Illustrative entries</small></article><article><span>Orders</span><b>—</b><small>No order system connected</small></article><article><span>Inquiries</span><b>—</b><small>Messages open in WhatsApp</small></article></div><div class="admin-card"><span class="eyebrow">NEXT STEPS</span><h2>Prepare AdGems for launch</h2><ol><li>Replace sample catalogue entries with verified inventory.</li><li>Upload your own gemstone photography and business policies.</li><li>Connect secure hosting, payments and a protected admin backend.</li></ol><a class="button button-dark" href="${href('admin/products-list.html')}">Review catalogue preview ↗</a></div>`;
		else if (page === 'products-list') panel = `<div class="admin-card"><span class="eyebrow">LOCAL PREVIEW</span><h2>Catalogue entries</h2><p>These sample entries are defined in the site's JavaScript. This page does not save product edits.</p>${products.map((p) => `<div class="admin-row"><span>${esc(p.sku)}</span><b>${esc(p.name)}</b><span>${esc(titleCase(p.category))}</span><span>${priceLabel(p)}</span><button type="button" class="button button-outline button-small" data-delete-sku="${esc(p.sku)}">Delete</button></div>`).join('')}</div>`;
		else if (page === 'add-product') panel = `<div class="admin-card"><span class="eyebrow">CATALOGUE · DATABASE</span><h2>Add a gemstone</h2><p>Saved products are stored in the database and appear on the website automatically. Leave Price blank for "Price on request".</p><form data-add-product-form class="inquiry-form">
<div class="form-row">${formField('SKU (unique, e.g. AG-009)', 'sku')}${formField('Stone name', 'name')}</div>
<div class="form-row">${formField('Category (tourmaline, sapphire, emerald…)', 'category')}${formField('Collection', 'collection', 'text', false, 'e.g. New arrivals')}</div>
<div class="form-row">${formField('Price USD (blank = on request)', 'priceUSD', 'text', false)}${formField('Weight (ct)', 'weightCt', 'text', false)}</div>
<div class="form-row">${formField('Shape / cut', 'shape', 'text', false)}${formField('Colour', 'color', 'text', false)}</div>
<div class="form-row">${formField('Locality / origin', 'locality', 'text', false)}${formField('Clarity', 'clarity', 'text', false)}</div>
<div class="form-row">${formField('Dimensions (mm)', 'dimensionMm', 'text', false)}${formField('Treatment', 'treatment', 'text', false)}</div>
${formField('Description', 'description', 'textarea', false)}
<label class="form-field"><span>Photo</span><input type="file" name="photo" accept="image/*"></label>
${formField('…or photo URL', 'photoUrl', 'text', false)}
<button class="button button-dark" type="submit">Save product</button>
<div class="form-feedback" aria-live="polite"></div></form></div>`;
		else if (page === 'settings') panel = `<div class="admin-card"><span class="eyebrow">STORE SETUP CHECKLIST</span><h2>Before you launch</h2><ul><li>Confirm business email, legal name and contact details.</li><li>Review shipping, return, privacy and payment policies.</li><li>Connect domain, secure hosting, analytics and a mailing service as needed.</li><li>Use a real authenticated admin and server-side database for customer or order data.</li></ul><p class="notice-box">The current admin pages are public static previews. Do not enter private customer information here.</p></div>`;
		else panel = `<div class="admin-card"><span class="eyebrow">NOT CONNECTED</span><h2>${page === 'orders' ? 'No order database yet.' : 'No inquiry inbox yet.'}</h2><p>${page === 'orders' ? 'This front end does not process online payments or maintain orders.' : 'Customer messages are sent only when the customer chooses to open and send a WhatsApp inquiry.'}</p><a class="button button-outline" href="${href('admin/settings.html')}">See launch checklist</a></div>`;
		return `<section class="admin-shell"><aside class="admin-side"><span class="eyebrow">ADGEMS STUDIO</span>${links.map(([label, target]) => `<a class="${file === target ? 'active' : ''}" href="${href(`admin/${target}`)}">${label}<span>↗</span></a>`).join('')}<p>Preview workspace<br>Local browser only</p></aside><div class="admin-main"><div class="admin-title"><div><span class="eyebrow">STUDIO · PREVIEW</span><h1>${titles[page] || 'Studio'}</h1></div><span class="admin-status">STATIC DEMO</span></div><div class="notice-box">This is a front-end preview, not a secure admin system. It has no login, database, payment gateway or customer records.</div>${panel}</div></section>`;
	}

	function pageContent() {
		if (isAdmin) return adminPage();
		if (categorySlug) return listing(categorySlug);
		if (file === 'index.html') return home();
		if (file === 'shop.html') return listing();
		if (file === 'product.html') return productDetail();
		if (file === 'cart.html') return cartPage();
		if (file === 'wishlist.html') return wishlistPage();
		if (file === 'checkout.html') return checkout();
		if (file === 'contact.html') return contactPage(false);
		if (file === 'custom-order.html') return contactPage(true);
		if (file === 'about.html') return homeStory();
		if (file === 'exhibitions.html') return exhibitions();
		if (file === 'birthstones.html') return birthstones();
		if (file === 'blog.html' || (folder === 'blog' && file === 'index.html')) return blogPage();
		if (file === 'blog-post.html') return blogPost();
		if (file === 'order-status.html') return orderStatus();
		if (folder === 'pages' && infoPages[file]) { const [title, kicker, copy, body] = infoPages[file]; return contentPage(title, kicker, copy, body); }
		return home();
	}

	function setTitle() {
		const product = file === 'product.html' ? productBySku(url.searchParams.get('sku')) : null;
		const pageNames = { 'index.html': 'Natural Gemstones & Personal Finds', 'shop.html': 'Explore Gemstones', 'product.html': product?.name || 'Gemstone details', 'cart.html': 'Inquiry Bag', 'wishlist.html': 'Wishlist', 'checkout.html': 'Send an Inquiry', 'contact.html': 'Contact', 'custom-order.html': 'Custom Orders', 'about.html': 'Our Story', 'exhibitions.html': 'Shows & Exhibitions', 'birthstones.html': 'Birthstone Guide', 'blog.html': 'The Gem Journal', 'blog-post.html': 'The Gem Journal', 'order-status.html': 'Order Status' };
		document.title = `${categorySlug ? titleCase(categorySlug) : (isAdmin ? 'Studio preview' : (pageNames[file] || titleCase(file.replace('.html', ''))))} | AdGems`;
	}

	function updateCounts() {
		document.querySelectorAll('[data-cart-count]').forEach((el) => { el.textContent = cart ? cart.count() : 0; });
		document.querySelectorAll('[data-wishlist-count]').forEach((el) => { el.textContent = wishlist ? wishlist.all().length : 0; });
	}

	let toastTimer;
	function toast(message) {
		const node = $('.toast');
		if (!node) return;
		node.textContent = message;
		node.classList.add('visible');
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => node.classList.remove('visible'), 2600);
	}

	function rerender() {
		const main = $('main');
		if (main) main.innerHTML = pageContent();
		setTitle();
		updateCounts();
		initHome();
	}

	document.body.innerHTML = `${header()}<main id="main-content">${pageContent()}</main>${footer()}`;
	setTitle();
	updateCounts();
	initHome();

	document.addEventListener('click', (event) => {
		const menu = event.target.closest('.menu-toggle');
		if (menu) { const nav = $('.main-nav'); const open = nav.classList.toggle('is-open'); menu.setAttribute('aria-expanded', String(open)); return; }
		const add = event.target.closest('[data-add]');
		if (add) { cart?.add(add.dataset.add); updateCounts(); toast('Added to your inquiry bag'); return; }
		const save = event.target.closest('[data-wishlist]');
		if (save) { wishlist?.toggle(save.dataset.wishlist); if (file === 'wishlist.html') rerender(); else { save.classList.toggle('is-saved'); save.textContent = wishlist?.has(save.dataset.wishlist) ? '♥' : '♡'; } updateCounts(); toast(wishlist?.has(save.dataset.wishlist) ? 'Saved to your wishlist' : 'Removed from your wishlist'); return; }
		const remove = event.target.closest('[data-remove]');
		if (remove) { cart?.remove(remove.dataset.remove); rerender(); return; }
		const qty = event.target.closest('[data-qty]');
		if (qty) { const value = Number(qty.dataset.value); value < 1 ? cart?.remove(qty.dataset.qty) : cart?.set(qty.dataset.qty, value); rerender(); }
	});

	document.addEventListener('submit', (event) => {
		const searchForm = event.target.closest('[data-list-search]');
		if (searchForm) { event.preventDefault(); const query = new FormData(searchForm).get('q') || ''; window.location.href = `${href('shop.html')}?q=${encodeURIComponent(query)}`; return; }
		const subscribe = event.target.closest('[data-subscribe-form]');
		if (subscribe) {
			event.preventDefault();
			const email = String(new FormData(subscribe).get('email') || '').trim();
			const feedback = $('.subscribe-feedback', subscribe.parentElement);
			if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { feedback.textContent = 'Please enter a valid email address.'; return; }
			feedback.textContent = 'Joining…';
			const save = window.AdGemsDB?.saveSubscriber ? window.AdGemsDB.saveSubscriber(email) : Promise.resolve(false);
			save.then((ok) => {
				if (ok) { feedback.textContent = 'Thank you — you are subscribed. New stones will reach your inbox first.'; subscribe.reset(); }
				else { feedback.innerHTML = `Almost there — <a href="${wa(`Hello AD Gemz, please subscribe ${email} to your newsletter.`)}" target="_blank" rel="noopener">confirm on WhatsApp ↗</a> and we will add you.`; }
			}).catch(() => { feedback.innerHTML = `Almost there — <a href="${wa(`Hello AD Gemz, please subscribe ${email} to your newsletter.`)}" target="_blank" rel="noopener">confirm on WhatsApp ↗</a> and we will add you.`; });
			return;
		}
		const inquiry = event.target.closest('[data-inquiry-form]');
		if (inquiry) {
			event.preventDefault();
			const data = Object.fromEntries(new FormData(inquiry).entries());
			const kind = inquiry.dataset.inquiryForm === 'custom' ? 'Custom order request' : 'Website inquiry';
			window.AdGemsDB?.saveInquiry?.({ ...data, kind });
			const details = Object.entries(data).filter(([, value]) => String(value).trim()).map(([key, value]) => `${titleCase(key)}: ${value}`).join('\n');
			window.open(wa(`Hello AdGems — ${kind}\n${details}`), '_blank', 'noopener');
			$('.form-feedback', inquiry).textContent = 'WhatsApp opened in a new tab. Review your message there and press Send.';
			return;
		}
		const orderForm = event.target.closest('[data-checkout-form]');
		if (orderForm) {
			event.preventDefault();
			const data = Object.fromEntries(new FormData(orderForm).entries());
			const selections = (cart?.all() || []).map((entry) => `${productBySku(entry.sku)?.name || entry.sku} (${entry.sku}) × ${entry.quantity}`).join('\n') || 'No stones selected yet';
			const details = Object.entries(data).filter(([, value]) => String(value).trim()).map(([key, value]) => `${titleCase(key)}: ${value}`).join('\n');
			window.AdGemsDB?.saveInquiry?.({ ...data, kind: 'Checkout inquiry', selection: selections });
			window.open(wa(`Hello AdGems — please confirm this inquiry.\n\nSelection:\n${selections}\n\n${details}`), '_blank', 'noopener');
			$('.form-feedback', orderForm).textContent = 'WhatsApp opened in a new tab. Review your message there and press Send. No payment was made.';
		}
	});

	document.addEventListener('submit', (event) => {
		const addForm = event.target.closest('[data-add-product-form]');
		if (!addForm) return;
		event.preventDefault();
		const feedback = $('.form-feedback', addForm);
		if (!window.AdGemsDB?.configured) { feedback.textContent = 'Database is not connected yet, so this form cannot save. The site owner must finish the Firebase setup first.'; return; }
		const data = Object.fromEntries(new FormData(addForm).entries());
		const product = {
			sku: String(data.sku || '').trim(), name: String(data.name || '').trim(),
			category: String(data.category || '').trim().toLowerCase().replace(/\s+/g, '-'),
			collection: String(data.collection || '').trim() || 'New arrivals',
			priceUSD: data.priceUSD ? Number(data.priceUSD) : null,
			status: data.priceUSD ? 'available' : 'por',
			weightCt: data.weightCt ? Number(data.weightCt) : null,
			dimensionMm: String(data.dimensionMm || '').trim() || 'Details on request',
			clarity: String(data.clarity || '').trim() || 'Details on request',
			shape: String(data.shape || '').trim(), treatment: String(data.treatment || '').trim() || 'To be confirmed',
			color: String(data.color || '').trim(), locality: String(data.locality || '').trim() || 'Details on request',
			images: data.photoUrl ? [String(data.photoUrl).trim()] : [],
			description: String(data.description || '').trim()
		};
		if (!product.sku || !product.name || !product.category) { feedback.textContent = 'SKU, name and category are required.'; return; }
		const photo = addForm.querySelector('input[name="photo"]')?.files?.[0] || null;
		feedback.textContent = 'Saving…';
		window.AdGemsDB.addProduct(product, photo).then(() => {
			feedback.textContent = `Saved ${product.sku}. It will appear on the website shortly.`;
			addForm.reset();
		}).catch(() => { feedback.textContent = 'Save failed. Make sure you are signed in as the admin.'; });
	});

	function confirmDeleteProduct(sku) {
		return new Promise((resolve) => {
			const product = products.find((p) => p.sku === sku);
			const label = product ? `${product.name} (${sku})` : sku;
			const overlay = document.createElement('div');
			overlay.className = 'delete-modal-overlay';
			overlay.innerHTML = `<div class="delete-modal" role="alertdialog" aria-modal="true" aria-labelledby="delete-modal-title"><span class="eyebrow">AD GEMZ ADMIN</span><h2 id="delete-modal-title">Delete this product?</h2><p>Delete <strong>${esc(label)}</strong> from the database? This cannot be undone.</p><div class="delete-modal-actions"><button type="button" class="button button-outline" data-delete-cancel>Cancel</button><button type="button" class="button delete-modal-confirm" data-delete-confirm>Delete</button></div></div>`;
			const close = (result) => { overlay.remove(); document.removeEventListener('keydown', onKey); resolve(result); };
			const onKey = (e) => { if (e.key === 'Escape') close(false); };
			overlay.addEventListener('click', (e) => {
				if (e.target === overlay || e.target.closest('[data-delete-cancel]')) close(false);
				else if (e.target.closest('[data-delete-confirm]')) close(true);
			});
			document.addEventListener('keydown', onKey);
			document.body.appendChild(overlay);
			overlay.querySelector('[data-delete-cancel]').focus();
		});
	}

	document.addEventListener('click', async (event) => {
		const del = event.target.closest('[data-delete-sku]');
		if (!del) return;
		if (!window.AdGemsDB?.configured) { toast('Database is not connected yet.'); return; }
		if (!await confirmDeleteProduct(del.dataset.deleteSku)) return;
		window.AdGemsDB.deleteProduct(del.dataset.deleteSku).then(() => {
			products = products.filter((p) => p.sku !== del.dataset.deleteSku);
			rerender();
			toast('Product deleted.');
		}).catch(() => toast('Delete failed. Make sure you are signed in as the admin.'));
	});

	document.addEventListener('change', (event) => {
		if (!event.target.matches('[data-sort]')) return;
		const category = categorySlug;
		const query = url.searchParams.get('q') || '';
		const sorted = applyFilters(products, category, query, event.target.value);
		const gridNode = $('[data-products-grid]');
		if (gridNode) gridNode.innerHTML = grid(sorted);
	});

	window.addEventListener('adgems:products-ready', (event) => {
		if (Array.isArray(event.detail) && event.detail.length) { products = event.detail; productsLive = true; rerender(); }
	});

	window.addEventListener('adgems:cart', updateCounts);
	window.addEventListener('adgems:wishlist', updateCounts);
})();
