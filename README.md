# AdGems — gemstone storefront

A responsive, original static-site storefront built with HTML, CSS and vanilla JavaScript. No build step or package installation is required. Open `index.html` directly or serve the folder from a local web server.

## Included

- Homepage, gemstone catalogue, category listings, product details, inquiry bag, wishlist and inquiry checkout.
- About, custom-order and contact forms; birthstone guide; journal; exhibitions; FAQs and policy pages.
- Studio preview pages under `admin/`.
- Responsive layout, mobile menu, catalogue search/sort, browser-local cart and wishlist, and WhatsApp inquiry links.

## Catalogue and brand details

- The visible starter catalogue is in `assets/js/products.js`; structured sample records are also in `data/products.json`.
- Replace the illustrative catalogue with verified products, current availability, prices, weights, measurements, treatment/origin details and your own photographs before launch.
- Product prices are inquiry-only by default. Change the data and display logic only when you have confirmed prices.
- WhatsApp uses the business number from the original project notes: +92 340 1073635. Update it in `assets/js/main.js` and `assets/js/forms.js` if needed.
- `data/categories.json` lists the category routes. `data/testimonials.json` is intentionally empty; add only genuine customer reviews with permission.

## Important limitations before taking orders

- This is a front-end demonstration. Forms open a prefilled WhatsApp message; the site does not store or submit customer data.
- Cart and wishlist are saved in the visitor's browser only. Checkout does not accept payment or create an order; order tracking is not connected.
- The admin pages are public, static previews with no authentication, database or editing capability. Do not store private data there.
- Shipping, payment, returns, privacy and terms pages contain starter copy and require your real business terms and appropriate legal review.
- Product photos and typefaces use remote image/font URLs. Replace these with licensed business-owned assets for a fully self-contained production site.

## Before launch

1. Replace demo copy, sample products and imagery with approved, accurate business content.
2. Verify the WhatsApp number, business identity, contact channels and all commercial policies.
3. Use secure hosting and connect a backend, order database, payment provider and authenticated admin if you want online checkout or order management.
4. Test every route on mobile and desktop, including WhatsApp links and image loading.
