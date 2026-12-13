/* AdGems — Firebase database layer (Firestore + Auth + Storage).
   Loads as an ES module. If no real config is present, it quietly does nothing
   and the site keeps using the sample catalogue in products.js. */
const cfg = window.AdGemsFirebaseConfig || {};
const configured = cfg.apiKey && cfg.apiKey !== "PASTE_FROM_FIREBASE_CONSOLE" && cfg.projectId;

if (!configured) {
	window.AdGemsDB = { configured: false };
} else {
	try {
		const [{ initializeApp }, fs, au, st] = await Promise.all([
			import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js"),
			import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"),
			import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
			import("https://www.gstatic.com/firebasejs/10.12.2/firebase-storage.js")
		]);
		const app = initializeApp(cfg);
		const db = fs.getFirestore(app);
		const auth = au.getAuth(app);
		const storage = st.getStorage(app);
		const onAdminPage = window.location.pathname.includes("/admin/");

		const samplesByCategory = {};
		(window.AdGemsProducts || []).forEach((p) => { if (p && p.category && !samplesByCategory[p.category]) samplesByCategory[p.category] = p; });
		const toProduct = (docSnap) => {
			const p = { ...docSnap.data() };
			/* Normalize values the admin form can leave blank or non-numeric. */
			const num = (v) => { const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^0-9.]/g, '')); return Number.isFinite(n) && n > 0 ? n : null; };
			p.weightCt = num(p.weightCt);
			p.priceUSD = num(p.priceUSD ?? p.price);
			if (!p.status) p.status = p.priceUSD ? "available" : "por";
			if (!Array.isArray(p.images) || !p.images.length) {
				const sample = samplesByCategory[p.category] || (window.AdGemsProducts || [])[0];
				p.images = sample ? sample.images : [];
			}
			return p;
		};

		async function fetchProducts() {
			const snap = await fs.getDocs(fs.collection(db, "products"));
			const items = snap.docs.map(toProduct).filter((p) => p && p.sku);
			items.sort((a, b) => String(a.sku).localeCompare(String(b.sku)));
			return items;
		}

		/* Product photos are stored inside the product document as a compressed
		   data URL — Firebase Storage needs the paid Blaze plan, this does not. */
		function fileToDataUrl(file) {
			return new Promise((resolve, reject) => {
				const url = URL.createObjectURL(file);
				const img = new Image();
				img.onload = () => {
					const max = 1000;
					const scale = Math.min(1, max / Math.max(img.width, img.height));
					const canvas = document.createElement("canvas");
					canvas.width = Math.round(img.width * scale);
					canvas.height = Math.round(img.height * scale);
					canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
					URL.revokeObjectURL(url);
					resolve(canvas.toDataURL("image/jpeg", 0.82));
				};
				img.onerror = reject;
				img.src = url;
			});
		}

		window.AdGemsDB = {
			configured: true,
			async saveInquiry(data) {
				try {
					await fs.addDoc(fs.collection(db, "inquiries"), {
						...data,
						createdAt: new Date().toISOString(),
						page: window.location.pathname
					});
				} catch (err) { console.warn("Inquiry save failed", err); }
			},
			async saveSubscriber(email) {
				try {
					await fs.addDoc(fs.collection(db, "subscribers"), {
						email, createdAt: new Date().toISOString(), page: window.location.pathname
					});
					return true;
				} catch (err) {
					/* subscribers rules may not allow public writes yet — fall back to inquiries */
					try {
						await fs.addDoc(fs.collection(db, "inquiries"), {
							email, kind: "Newsletter subscription",
							createdAt: new Date().toISOString(), page: window.location.pathname
						});
						return true;
					} catch (_) { console.warn("Subscriber save failed", err); return false; }
				}
			},
			async addProduct(product, imageFile) {
				if (imageFile) {
					try { product.images = [await fileToDataUrl(imageFile)]; }
					catch (err) { console.warn("Photo processing failed; saving product without the photo.", err); }
				}
				await fs.setDoc(fs.doc(db, "products", product.sku), product);
			},
			async deleteProduct(sku) {
				await fs.deleteDoc(fs.doc(db, "products", sku));
			},
			async seedIfEmpty(samples) {
				const existing = await fetchProducts();
				if (existing.length === 0 && Array.isArray(samples)) {
					for (const p of samples) {
						await fs.setDoc(fs.doc(db, "products", p.sku), p);
					}
				}
			},
			signIn(email, password) { return au.signInWithEmailAndPassword(auth, email, password); },
			signOut() { return au.signOut(auth); }
		};

		/* Live catalogue: replace sample products with database products when present. */
		fetchProducts().then((items) => {
			if (items.length) {
				window.dispatchEvent(new CustomEvent("adgems:products-ready", { detail: items }));
			}
		}).catch((err) => console.warn("Product fetch failed", err));

		/* Admin gate: admin pages require a signed-in admin once Firebase is configured. */
		if (onAdminPage) {
			au.onAuthStateChanged(auth, (user) => {
				const old = document.getElementById("adgems-login-gate");
				if (old) old.remove();
				const oldBar = document.getElementById("adgems-admin-bar");
				if (oldBar) oldBar.remove();
				if (!user) {
					const gate = document.createElement("div");
					gate.id = "adgems-login-gate";
					gate.style.cssText = "position:fixed;inset:0;z-index:999;background:#102d26;display:flex;align-items:center;justify-content:center;padding:20px";
					gate.innerHTML = `<form id="adgems-login-form" style="background:#fffefa;padding:34px;max-width:360px;width:100%;border-radius:6px;font-family:Arial,sans-serif">
						<h2 style="margin:0 0 6px;font-family:Georgia,serif;color:#183b32">AdGems Studio</h2>
						<p style="margin:0 0 18px;color:#777d75;font-size:13px">Sign in with the admin account to manage the catalogue.</p>
						<label style="display:block;font-size:12px;margin-bottom:12px">Email<br><input name="email" type="email" required style="width:100%;padding:10px;margin-top:4px;border:1px solid #ccc"></label>
						<label style="display:block;font-size:12px;margin-bottom:16px">Password<br><input name="password" type="password" required style="width:100%;padding:10px;margin-top:4px;border:1px solid #ccc"></label>
						<button type="submit" style="width:100%;padding:12px;background:#183b32;color:#fff;border:0;cursor:pointer;font-weight:700">Sign in</button>
						<p id="adgems-login-error" style="color:#b3261e;font-size:12px;min-height:16px;margin:10px 0 0"></p>
					</form>`;
					document.body.appendChild(gate);
					gate.querySelector("#adgems-login-form").addEventListener("submit", async (e) => {
						e.preventDefault();
						const fd = new FormData(e.target);
						try {
							await window.AdGemsDB.signIn(fd.get("email"), fd.get("password"));
						} catch (err) {
							gate.querySelector("#adgems-login-error").textContent = "Sign-in failed. Check the email and password.";
						}
					});
				} else {
					window.AdGemsDB.seedIfEmpty(window.AdGemsProducts || []).catch(() => {});
					const bar = document.createElement("div");
					bar.id = "adgems-admin-bar";
					bar.style.cssText = "position:fixed;right:16px;bottom:16px;z-index:998;background:#183b32;color:#fff;padding:8px 12px;font:12px Arial,sans-serif;border-radius:4px;box-shadow:0 6px 20px rgba(0,0,0,.25)";
					bar.innerHTML = `Admin: ${user.email} · <a href="#" id="adgems-signout" style="color:#e7dfd1">Sign out</a>`;
					document.body.appendChild(bar);
					bar.querySelector("#adgems-signout").addEventListener("click", (e) => { e.preventDefault(); window.AdGemsDB.signOut(); });
				}
			});
		}
	} catch (err) {
		console.warn("Firebase failed to load; site continues without database.", err);
		window.AdGemsDB = { configured: false };
	}
}
