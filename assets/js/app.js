/* ============================================================
   JANAN WATCH - static site engine (vanilla JavaScript)
   Cart, wishlist, catalog filters, product page, search,
   checkout and small UI behaviours.
   ============================================================ */
(function () {
  "use strict";

  var DB = window.JANAN_DB || {};
  var settings = DB.settings || {};
  var products = DB.products || [];
  var categories = (DB.categories || []).slice().sort(function (a, b) { return a.order - b.order; });
  var reviews = DB.reviews || [];
  var coupons = DB.coupons || [];

  var CART_KEY = "janan_cart_v1";
  var WISH_KEY = "janan_wishlist_v1";
  var ORDER_SEQ_KEY = "janan_order_seq";
  var SUBS_KEY = "janan_subscribers_v1";

  var SHIPPING_FEE = Number(settings.shippingFee || 0);
  var FREE_SHIPPING = Number(settings.freeShippingThreshold || 0);
  var WA_DIGITS = String(settings.whatsappNumber || "").replace(/[^\d]/g, "");

  /* ------------------------------------------------------------
     Icons (same stroke paths as the original design system)
     ------------------------------------------------------------ */
  var STROKE_PATHS = {
    "shield-check": ["M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Z", "m9 11.5 2 2 4-4"],
    truck: ["M3 6h11v10H3z", "M14 9h4l3 3v4h-7", "M7 19a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Z", "M18 19a1.6 1.6 0 1 0 0-3.2 1.6 1.6 0 0 0 0 3.2Z"],
    headset: ["M4 14v-2a8 8 0 0 1 16 0v2", "M4 14h2a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-5Z", "M20 14h-2a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h1a1 1 0 0 0 1-1v-5Z", "M19 20v1a2 2 0 0 1-2 2h-3"],
    arrow: ["M4 12h15", "m13 6 6 6-6 6"],
    "arrow-left": ["M20 12H5", "m11 6-6 6 6 6"],
    search: ["M10.8 18a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4Z", "m16.2 16.2 4.8 4.8"],
    heart: ["M12 20.5s-7.5-4.5-7.5-10a4.3 4.3 0 0 1 7.5-2.8 4.3 4.3 0 0 1 7.5 2.8c0 5.5-7.5 10-7.5 10Z"],
    bag: ["M6 8h12l1 12H5L6 8Z", "M9 8V6a3 3 0 0 1 6 0v2"],
    phone: ["M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4 5.2 2 2 0 0 1 6 3Z"],
    mail: ["M3 6h18v12H3z", "m3 7 9 6 9-6"],
    pin: ["M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z", "M12 12.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"],
    clock: ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "M12 7v5l3.5 2"],
    check: ["m4 12.5 5 5L20 6.5"],
    "check-circle": ["M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Z", "m8 12 2.5 2.5L16 9"],
    close: ["M5 5l14 14", "M19 5 5 19"],
    plus: ["M12 5v14", "M5 12h14"],
    minus: ["M5 12h14"],
    trash: ["M4 7h16", "M10 4h4", "M6 7l1 13h10l1-13", "M10 11v5", "M14 11v5"],
    sparkle: ["M12 3v4", "M12 17v4", "M3 12h4", "M17 12h4", "m6.3 6.3 2.4 2.4", "m15.3 15.3 2.4 2.4", "m17.7 6.3-2.4 2.4", "m8.7 15.3-2.4 2.4"],
    alert: ["M12 3 2 21h20L12 3Z", "M12 9v5", "M12 17h.01"],
    zoom: ["M10.8 18a7.2 7.2 0 1 0 0-14.4 7.2 7.2 0 0 0 0 14.4Z", "m16.2 16.2 4.8 4.8", "M8 10.8h5.6", "M10.8 8v5.6"],
    package: ["M12 3 4 7v10l8 4 8-4V7l-8-4Z", "m4 7 8 4 8-4", "M12 11v10"],
    refresh: ["M20 12a8 8 0 1 1-2.3-5.6", "M20 4v4h-4"],
    filter: ["M4 5h16", "M7 12h10", "M10 19h4"],
    chevron: ["m9 6 6 6-6 6"],
    watch: ["M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z", "M9 3h6l1 3H8l1-3Z", "M9 21h6l1-3H8l1 3Z", "M12 9v3l2 1"],
    message: ["M21 12a8 8 0 0 1-11.6 7.2L4 21l1.8-5.4A8 8 0 1 1 21 12Z"],
    x: ["M5 5l14 14", "M19 5 5 19"]
  };

  function icon(name, size, className) {
    var paths = STROKE_PATHS[name] || [];
    var svg = '<svg width="' + (size || 20) + '" height="' + (size || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"';
    if (className) svg += ' class="' + className + '"';
    svg += ">" + paths.map(function (d) { return '<path d="' + d + '"></path>'; }).join("") + "</svg>";
    return svg;
  }

  function starIcon(size, filled) {
    return '<svg width="' + (size || 11) + '" height="' + (size || 11) + '" viewBox="0 0 24 24" fill="' +
      (filled ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.4" aria-hidden="true"' +
      (filled ? "" : ' class="is-empty"') + '><path d="m12 2.6 2.9 6 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.5l6.6-.9 2.9-6Z"></path></svg>';
  }

  function starsHTML(rating, size) {
    var out = '<span class="p-stars" aria-label="Rated ' + rating + ' out of 5">';
    for (var i = 1; i <= 5; i++) out += starIcon(size || 11, i <= Math.round(rating));
    return out + "</span>";
  }

  var WA_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.2-1.8-.9-2.1-1-.3-.1-.5-.2-.7.1-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.4-1.5-.9-.8-1.5-1.8-1.7-2.1-.2-.3 0-.5.1-.6.1-.1.3-.4.5-.5.2-.2.2-.3.3-.5.1-.2 0-.4 0-.5 0-.2-.7-1.7-.9-2.3-.2-.5-.5-.5-.7-.5h-.6c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.8 0 1.7 1.2 3.3 1.4 3.5.2.2 2.3 3.6 5.7 5 .8.3 1.4.5 1.9.6.8.2 1.5.2 2.1.1.6-.1 1.8-.7 2.1-1.4.3-.7.3-1.4.2-1.5-.1-.2-.3-.2-.6-.4ZM12 21.5a9.5 9.5 0 0 1-4.8-1.3L3 21.5l1.4-4.1A9.5 9.5 0 1 1 12 21.5ZM12 1.5C6.2 1.5 1.5 6.2 1.5 12c0 1.9.5 3.6 1.4 5.1L1 23l6-1.8c1.5.8 3.2 1.3 5 1.3 5.8 0 10.5-4.7 10.5-10.5S17.8 1.5 12 1.5Z"></path></svg>';

  /* ------------------------------------------------------------
     Helpers
     ------------------------------------------------------------ */
  var priceFormatter = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });
  function formatPrice(value) { return "Rs " + priceFormatter.format(Number(value) || 0); }
  function formatDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return iso || "";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  }
  function discountPercent(price, salePrice) {
    if (!salePrice || salePrice >= price) return null;
    return Math.round(((price - salePrice) / price) * 100);
  }
  function asset(path) { return String(path || "").replace(/^\/+/, ""); }
  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function param(name) { return new URLSearchParams(location.search).get(name) || ""; }
  function waLink(message) {
    return "https://wa.me/" + WA_DIGITS + (message ? "?text=" + encodeURIComponent(message) : "");
  }
  function readLS(key) {
    try { var raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : []; }
    catch (e) { return []; }
  }
  function writeLS(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage unavailable */ }
  }

  /* ------------------------------------------------------------
     Ratings
     ------------------------------------------------------------ */
  function ratingFor(productId) {
    var list = reviews.filter(function (r) { return r.productId === productId && r.approved; });
    if (!list.length) return { rating: 0, reviewCount: 0 };
    var sum = list.reduce(function (acc, r) { return acc + Number(r.rating || 0); }, 0);
    return { rating: Math.round((sum / list.length) * 10) / 10, reviewCount: list.length };
  }

  function rated(p) {
    var r = ratingFor(p.id);
    var cat = categories.filter(function (c) { return c.id === p.categoryId; })[0];
    return Object.assign({}, p, {
      rating: r.rating,
      reviewCount: r.reviewCount,
      categoryName: cat ? cat.name : "Watches",
      categorySlug: cat ? cat.slug : "watches"
    });
  }

  var ratedProducts = products.filter(function (p) { return p.status === "published"; }).map(rated);

  function approvedReviews(productId) {
    return reviews.filter(function (r) { return r.productId === productId && r.approved; })
      .sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
  }

  function relatedProducts(product, limit) {
    var all = ratedProducts.filter(function (p) { return p.id !== product.id; });
    function score(p) {
      var s = p.categoryId === product.categoryId ? 3 : 0;
      s += p.tags.filter(function (t) { return product.tags.indexOf(t) !== -1; }).length;
      if (p.bestSeller) s += 0.5;
      return s;
    }
    return all.sort(function (a, b) { return score(b) - score(a); }).slice(0, limit || 4);
  }

  /* ------------------------------------------------------------
     Toasts
     ------------------------------------------------------------ */
  var toastStack = document.querySelector(".toast-stack");
  function toast(message, variant) {
    variant = variant || "default";
    if (!toastStack) { toastStack = document.createElement("div"); toastStack.className = "toast-stack"; toastStack.setAttribute("role", "status"); toastStack.setAttribute("aria-live", "polite"); document.body.appendChild(toastStack); }
    var el = document.createElement("div");
    el.className = "toast toast-" + variant;
    var name = variant === "success" ? "check-circle" : variant === "error" ? "alert" : "sparkle";
    el.innerHTML = icon(name, 17) + "<span>" + esc(message) + "</span>";
    toastStack.appendChild(el);
    while (toastStack.children.length > 3) toastStack.removeChild(toastStack.firstChild);
    setTimeout(function () { el.classList.add("is-leaving"); }, 3200);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 3500);
  }

  /* ------------------------------------------------------------
     Analytics (dataLayer ready)
     ------------------------------------------------------------ */
  window.dataLayer = window.dataLayer || [];
  function track(event, payload) {
    try { window.dataLayer.push(Object.assign({ event: event }, payload || {})); } catch (e) { /* ignore */ }
  }

  /* ------------------------------------------------------------
     Cart + wishlist state
     ------------------------------------------------------------ */
  var cart = readLS(CART_KEY).filter(function (i) { return i && i.productId && Number(i.qty) > 0; });
  var wishlist = readLS(WISH_KEY).filter(function (i) { return i && i.productId; });

  function saveCart() { writeLS(CART_KEY, cart); syncBadges(); }
  function saveWishlist() { writeLS(WISH_KEY, wishlist); syncBadges(); }

  function cartCount() { return cart.reduce(function (n, i) { return n + Number(i.qty || 0); }, 0); }
  function subtotal() { return cart.reduce(function (n, i) { return n + Number(i.price || 0) * Number(i.qty || 0); }, 0); }

  function addToCart(item, qty) {
    qty = Math.max(1, Number(qty) || 1);
    var existing = cart.filter(function (i) { return i.productId === item.productId; })[0];
    if (existing) {
      existing.qty = Math.max(1, Math.min(Number(existing.stock) || 99, Number(existing.qty) + qty));
      cart = cart.map(function (i) { return i.productId === item.productId ? existing : i; });
    } else {
      cart.push({
        productId: item.productId, slug: item.slug, name: item.name, price: Number(item.price),
        image: item.image, sku: item.sku, stock: Number(item.stock) || 0,
        qty: Math.max(1, Math.min(Number(item.stock) || 99, qty))
      });
    }
    saveCart();
    toast(item.name + " added to your cart", "success");
    track("add_to_cart", { product: item.name, price: Number(item.price), quantity: qty, currency: "PKR" });
  }

  function setCartQty(productId, qty) {
    cart = cart.map(function (i) {
      if (i.productId !== productId) return i;
      return Object.assign({}, i, { qty: Math.max(1, Math.min(Number(i.stock) || 99, qty)) });
    });
    saveCart();
  }

  function removeFromCart(productId) {
    cart = cart.filter(function (i) { return i.productId !== productId; });
    saveCart();
  }

  function clearCart() { cart = []; saveCart(); }

  function inWishlist(productId) { return wishlist.some(function (w) { return w.productId === productId; }); }

  function toggleWishlist(item) {
    var exists = inWishlist(item.productId);
    if (exists) wishlist = wishlist.filter(function (w) { return w.productId !== item.productId; });
    else wishlist.push({ productId: item.productId, slug: item.slug, name: item.name, price: Number(item.price), image: item.image });
    saveWishlist();
    toast(exists ? "Removed from your wishlist" : "Saved to your wishlist");
    track(exists ? "wishlist_removed" : "wishlist_added", { product: item.name });
    syncWishButtons(item.productId);
    if (document.querySelector("[data-wishlist-root]")) renderWishlistPage();
  }

  function syncWishButtons(productId) {
    var saved = inWishlist(productId);
    document.querySelectorAll('[data-wish="' + productId + '"]').forEach(function (btn) {
      btn.classList.toggle("is-active", saved);
      btn.setAttribute("aria-pressed", saved ? "true" : "false");
      if (btn.hasAttribute("data-wish-label")) btn.innerHTML = icon("heart", 16) + " " + (saved ? "Saved" : "Wishlist");
      var label = saved ? "Remove from wishlist" : "Save to wishlist";
      btn.setAttribute("aria-label", label);
    });
  }

  function syncBadges() {
    var count = cartCount();
    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = count;
      el.hidden = count === 0;
    });
    document.querySelectorAll("[data-wish-count]").forEach(function (el) {
      el.textContent = wishlist.length;
      el.hidden = wishlist.length === 0;
    });
    document.querySelectorAll("[data-cart-label]").forEach(function (el) {
      el.textContent = count > 0 ? "(" + count + ")" : "";
    });
    document.querySelectorAll("[data-cart-aria]").forEach(function (el) {
      el.setAttribute("aria-label", "Cart, " + count + " items");
    });
  }

  /* ------------------------------------------------------------
     Product card + search result markup
     ------------------------------------------------------------ */
  function productLink(slug) { return "product.html?id=" + encodeURIComponent(slug); }

  function cardHTML(p) {
    var price = p.salePrice != null ? p.salePrice : p.price;
    var discount = discountPercent(p.price, p.salePrice);
    var wished = inWishlist(p.id);
    var out = '<article class="p-card' + (p.bestSeller ? " has-best" : "") + '" data-js-card>';
    out += '<div class="p-media">';
    out += '<a href="' + productLink(p.slug) + '" aria-label="View ' + esc(p.name) + '">';
    out += '<img class="fill-img" src="' + asset(p.images[0]) + '" alt="' + esc(p.name + " — " + p.shortDescription) + '" loading="lazy">';
    out += "</a>";
    out += '<div class="p-badges">';
    if (discount) out += '<span class="p-badge sale">-' + discount + "%</span>";
    if (p.newArrival) out += '<span class="p-badge">New</span>';
    out += "</div>";
    if (p.bestSeller) out += '<span class="p-badge best">Best Seller</span>';
    out += '<button type="button" class="p-wish' + (wished ? " is-active" : "") + '" data-wish="' + p.id + '" aria-pressed="' + (wished ? "true" : "false") + '" aria-label="' + (wished ? "Remove from wishlist" : "Save to wishlist") + '">' + icon("heart", 20) + "</button>";
    out += "</div>";
    out += '<div class="p-body">';
    out += '<span class="p-cat">' + esc(p.categoryName) + "</span>";
    out += '<h3 class="p-name"><a href="' + productLink(p.slug) + '">' + esc(p.name) + "</a></h3>";
    if (p.reviewCount > 0) out += '<div class="p-rating">' + starsHTML(p.rating) + "<span>(" + p.reviewCount + ")</span></div>";
    else out += '<div class="p-rating"><span>New piece</span></div>';
    out += '<div class="p-price-row"><span class="p-price">' + formatPrice(price) + "</span>";
    if (p.salePrice != null) out += '<span class="p-old">' + formatPrice(p.price) + "</span>";
    out += "</div>";
    out += '<div class="p-actions">';
    out += '<a href="' + productLink(p.slug) + '" class="p-view">' + icon("arrow", 20) + "<span>View Details</span></a>";
    out += '<button type="button" class="p-add" data-add="' + p.id + '" data-qty="1" aria-label="Add ' + esc(p.name) + ' to cart"' + (p.stock <= 0 ? " disabled" : "") + ">" + icon(p.stock > 0 ? "bag" : "alert", 20) + "</button>";
    out += "</div></div></article>";
    return out;
  }

  function searchResultHTML(p) {
    var price = p.salePrice != null ? p.salePrice : p.price;
    return '<a href="' + productLink(p.slug) + '" class="search-result">' +
      '<span class="search-result-img"><img src="' + asset(p.images[0]) + '" alt="" width="50" height="50" loading="lazy"></span>' +
      "<span><span class=\"search-result-name\">" + esc(p.name) + "</span>" +
      '<span class="search-result-meta">' + esc(p.categoryName) + "</span></span>" +
      '<span class="search-result-price">' + formatPrice(price) + "</span></a>";
  }

  function findProduct(identifier) {
    if (!identifier) return null;
    return ratedProducts.filter(function (p) { return p.slug === identifier || p.id === identifier; })[0] || null;
  }

  /* ------------------------------------------------------------
     Product schema (JSON-LD for Google price rich snippets)
     ------------------------------------------------------------ */
  function upsertProductSchema(p) {
    if (!p) return;
    document.title = p.name + " — Price in Pakistan | Janan Watch";
    var metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc && p.shortDescription) {
      metaDesc.setAttribute("content", p.shortDescription + " Buy online at Janan Watch.");
    }

    var price = p.salePrice != null ? p.salePrice : p.price;
    var imgs = (p.images || []).map(function (img) {
      return new URL(asset(img), window.location.origin).href;
    });

    var existing = document.getElementById("janan-product-schema");
    if (existing) existing.remove();

    var payload = {
      "@context": "https://schema.org/",
      "@type": "Product",
      "name": p.name,
      "sku": p.sku || undefined,
      "image": imgs,
      "description": p.shortDescription || "",
      "brand": { "@type": "Brand", "name": settings.brandName || "Janan Watch" },
      "offers": {
        "@type": "Offer",
        "url": window.location.href,
        "priceCurrency": "PKR",
        "price": Number(price) || 0,
        "availability": p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        "itemCondition": "https://schema.org/NewCondition"
      }
    };

    var r = ratingFor(p.id);
    if (r.reviewCount > 0) {
      payload.aggregateRating = {
        "@type": "AggregateRating",
        "ratingValue": r.rating,
        "reviewCount": r.reviewCount
      };
    }

    var script = document.createElement("script");
    script.id = "janan-product-schema";
    script.type = "application/ld+json";
    script.textContent = JSON.stringify(payload);
    document.head.appendChild(script);
  }

  function initProductSchemaIfNeeded() {
    if (location.pathname.indexOf("product.html") === -1) return;
    var p = findProduct(param("id"));
    if (p) upsertProductSchema(p);
  }

  /* ------------------------------------------------------------
     Catalog querying (ported from lib/catalog.ts)
     ------------------------------------------------------------ */
  var PRICE_RANGES = {
    "under-4500": [0, 4499],
    "4500-5999": [4500, 5999],
    "6000-7999": [6000, 7999],
    "over-8000": [8000, Number.MAX_SAFE_INTEGER]
  };
  var COLOR_MATCHERS = {
    black: ["black", "noir", "gunmetal"],
    blue: ["blue", "navy", "cobalt"],
    green: ["green", "emerald"],
    gold: ["gold", "champagne"],
    silver: ["silver", "steel", "white"],
    brown: ["brown", "tan"],
    rose: ["rose"]
  };

  function matchesColors(p, selected) {
    if (!selected.length) return true;
    var dial = String((p.specs && p.specs.dialColor) || "").toLowerCase();
    var strapColor = String((p.specs && p.specs.strapColor) || "").toLowerCase();
    var caseMaterial = String((p.specs && p.specs.caseMaterial) || "").toLowerCase();
    return selected.some(function (color) {
      return (COLOR_MATCHERS[color] || [color]).some(function (needle) {
        return dial.indexOf(needle) !== -1 || strapColor.indexOf(needle) !== -1 || caseMaterial.indexOf(needle) !== -1;
      });
    });
  }

  function matchesStrap(p, selected) {
    if (!selected.length) return true;
    var strap = String((p.specs && p.specs.strapMaterial) || "").toLowerCase();
    return selected.some(function (s) {
      return s === "leather" ? strap.indexOf("leather") !== -1
        : s === "rubber" ? strap.indexOf("rubber") !== -1
        : strap.indexOf("steel") !== -1;
    });
  }

  function listParam(params, key) {
    return String(params.get(key) || "").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
  }

  function queryProducts(params, perPage) {
    perPage = perPage || 30;
    var page = Math.max(1, Number(params.get("page") || 1) || 1);
    var items = ratedProducts.slice();
    var term = String(params.get("q") || "").trim().toLowerCase();

    if (term) {
      items = items.filter(function (p) {
        return [p.name, p.sku, p.shortDescription, p.categoryName, (p.tags || []).join(" "), (p.specs && p.specs.model) || ""]
          .join(" ").toLowerCase().indexOf(term) !== -1;
      });
    }
    var cats = listParam(params, "category");
    if (cats.length) items = items.filter(function (p) { return cats.indexOf(p.categorySlug) !== -1; });

    var priceKey = params.get("price");
    if (priceKey && PRICE_RANGES[priceKey]) {
      var range = PRICE_RANGES[priceKey];
      items = items.filter(function (p) {
        var price = p.salePrice != null ? p.salePrice : p.price;
        return price >= range[0] && price <= range[1];
      });
    }

    var colors = listParam(params, "color");
    if (colors.length) items = items.filter(function (p) { return matchesColors(p, colors); });

    var straps = listParam(params, "strap");
    if (straps.length) items = items.filter(function (p) { return matchesStrap(p, straps); });

    var movement = params.get("movement");
    if (movement) items = items.filter(function (p) { return String((p.specs && p.specs.movement) || "").toLowerCase().indexOf(movement.toLowerCase()) !== -1; });

    if (params.get("availability") === "in-stock") items = items.filter(function (p) { return p.stock > 0; });

    var minRating = Number(params.get("rating") || 0);
    if (minRating) items = items.filter(function (p) { return p.rating >= minRating; });

    var flag = params.get("flag");
    if (flag === "new") items = items.filter(function (p) { return p.newArrival; });
    if (flag === "best") items = items.filter(function (p) { return p.bestSeller; });

    var sort = params.get("sort") || "featured";
    switch (sort) {
      case "newest": items.sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); }); break;
      case "price-asc": items.sort(function (a, b) { return (a.salePrice != null ? a.salePrice : a.price) - (b.salePrice != null ? b.salePrice : b.price); }); break;
      case "price-desc": items.sort(function (a, b) { return (b.salePrice != null ? b.salePrice : b.price) - (a.salePrice != null ? a.salePrice : a.price); }); break;
      case "best-selling": items.sort(function (a, b) { return Number(b.bestSeller) - Number(a.bestSeller); }); break;
      case "top-rated": items.sort(function (a, b) { return b.rating - a.rating; }); break;
      default: items.sort(function (a, b) { return Number(b.featured) - Number(a.featured) || new Date(b.createdAt) - new Date(a.createdAt); });
    }

    var total = items.length;
    var start = (page - 1) * perPage;
    return { items: items.slice(start, start + perPage), total: total, page: page, pages: Math.max(1, Math.ceil(total / perPage)), perPage: perPage };
  }

  /* ------------------------------------------------------------
     Header, drawer, search overlay
     ------------------------------------------------------------ */
  function initHeader() {
    var header = document.querySelector(".site-header");
    if (header) {
      var onScroll = function () { header.classList.toggle("is-scrolled", window.scrollY > 12); };
      onScroll();
      window.addEventListener("scroll", onScroll, { passive: true });
    }

    var drawer = document.querySelector(".mobile-drawer");
    var backdrop = document.querySelector(".drawer-backdrop");
    var overlay = document.querySelector(".search-overlay");
    var searchInput = overlay ? overlay.querySelector("input[type=search]") : null;

    function setBodyLock() {
      var locked = (drawer && drawer.classList.contains("is-open")) || (overlay && overlay.classList.contains("is-open"));
      document.body.style.overflow = locked ? "hidden" : "";
    }
    function openMenu() { if (drawer) { drawer.classList.add("is-open"); drawer.setAttribute("aria-hidden", "false"); } if (backdrop) backdrop.classList.add("is-open"); setBodyLock(); }
    function closeMenu() { if (drawer) { drawer.classList.remove("is-open"); drawer.setAttribute("aria-hidden", "true"); } if (backdrop) backdrop.classList.remove("is-open"); setBodyLock(); }
    function openSearch() {
      if (!overlay) return;
      overlay.classList.add("is-open");
      setBodyLock();
      setTimeout(function () { if (searchInput) searchInput.focus(); }, 80);
      track("search_opened", {});
    }
    function closeSearch() { if (overlay) overlay.classList.remove("is-open"); setBodyLock(); }
    window.__jananOpenSearch = openSearch;

    document.querySelectorAll("[data-open-menu]").forEach(function (b) { b.addEventListener("click", openMenu); });
    document.querySelectorAll("[data-close-menu]").forEach(function (b) { b.addEventListener("click", closeMenu); });
    document.querySelectorAll("[data-open-search]").forEach(function (b) {
      b.addEventListener("click", function () { closeMenu(); openSearch(); });
    });
    if (backdrop) backdrop.addEventListener("click", closeMenu);
    if (drawer) drawer.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", closeMenu); });

    if (overlay) {
      var closeBtns = overlay.querySelectorAll("[data-close-search]");
      closeBtns.forEach(function (b) { b.addEventListener("click", closeSearch); });
      overlay.addEventListener("click", function (e) { if (e.target === overlay) closeSearch(); });

      var resultsEl = overlay.querySelector(".search-results");
      var hintBlock = overlay.querySelector("[data-search-hint]");
      var form = overlay.querySelector("form");
      var lastTerm = "";

      function runSearch() {
        var term = String(searchInput.value || "").trim();
        if (term === lastTerm) return;
        lastTerm = term;
        if (term.length < 2) {
          if (resultsEl) resultsEl.innerHTML = "";
          if (hintBlock) hintBlock.hidden = false;
          return;
        }
        if (hintBlock) hintBlock.hidden = true;
        var lower = term.toLowerCase();
        var found = ratedProducts.filter(function (p) {
          return [p.name, p.sku, p.shortDescription, p.categoryName, (p.tags || []).join(" "), (p.specs && p.specs.model) || ""]
            .join(" ").toLowerCase().indexOf(lower) !== -1;
        }).slice(0, 6);
        if (resultsEl) {
          resultsEl.innerHTML = found.length
            ? found.map(searchResultHTML).join("")
            : '<p class="search-empty">No watches found for “' + esc(term) + '”. Try a different name or category.</p>';
        }
      }
      if (searchInput) searchInput.addEventListener("input", runSearch);
      overlay.querySelectorAll("[data-search-term]").forEach(function (chip) {
        chip.addEventListener("click", function () {
          if (!searchInput) return;
          searchInput.value = chip.getAttribute("data-search-term");
          lastTerm = "";
          runSearch();
          searchInput.focus();
        });
      });
      if (form) {
        form.addEventListener("submit", function (e) {
          e.preventDefault();
          var term = String(searchInput.value || "").trim();
          if (!term) return;
          track("search_performed", { query: term, location: "overlay" });
          location.href = "search.html?q=" + encodeURIComponent(term);
        });
      }
      var browseAll = overlay.querySelector("[data-search-browse]");
      if (browseAll) {
        browseAll.addEventListener("click", function (e) {
          var term = String(searchInput.value || "").trim();
          if (term) { e.preventDefault(); location.href = "search.html?q=" + encodeURIComponent(term); }
        });
      }
    }

    document.addEventListener("keydown", function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (window.__jananOpenSearch) window.__jananOpenSearch();
      }
      if (e.key === "Escape") { closeSearch(); closeMenu(); }
    });
  }

  /* ------------------------------------------------------------
     Settings hydration (WhatsApp numbers, contact links)
     ------------------------------------------------------------ */
  function initSettingsLinks() {
    document.querySelectorAll("[data-wa]").forEach(function (a) {
      var msg = a.getAttribute("data-wa-msg") || "";
      a.href = waLink(msg);
    });
    var values = { phone: settings.phone, email: settings.email, hours: settings.hours, location: settings.location };
    Object.keys(values).forEach(function (key) {
      document.querySelectorAll('[data-setting="' + key + '"]').forEach(function (el) {
        if (values[key]) el.textContent = values[key];
      });
    });
    if (settings.phone) {
      document.querySelectorAll("[data-setting-tel]").forEach(function (a) { a.href = "tel:" + String(settings.phone).replace(/\s/g, ""); });
    }
    if (settings.email) {
      document.querySelectorAll("[data-setting-mail]").forEach(function (a) { a.href = "mailto:" + settings.email; });
    }
    var socials = settings.socials || {};
    Object.keys(socials).forEach(function (key) {
      document.querySelectorAll('[data-social="' + key + '"]').forEach(function (a) { a.href = socials[key]; });
    });
    document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
  }

  /* ------------------------------------------------------------
     Reveal-on-scroll
     ------------------------------------------------------------ */
  function initReveal() {
    var nodes = document.querySelectorAll(".reveal");
    if (!nodes.length) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach(function (n) { n.classList.add("is-visible"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    nodes.forEach(function (n) { observer.observe(n); });
  }

  /* ------------------------------------------------------------
     Hero carousel
     ------------------------------------------------------------ */
  function initHero() {
    var hero = document.querySelector(".hero");
    if (!hero) return;
    var slides = hero.querySelectorAll(".hero-slide");
    var dots = hero.querySelectorAll(".hero-dot");
    if (slides.length < 2) return;
    var index = 0;
    var paused = false;
    var timer = null;

    function show(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach(function (s, n) {
        s.classList.toggle("is-active", n === index);
        s.setAttribute("aria-hidden", n === index ? "false" : "true");
      });
      dots.forEach(function (d, n) {
        d.classList.toggle("is-active", n === index);
        d.setAttribute("aria-selected", n === index ? "true" : "false");
      });
    }
    function start() {
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      timer = setInterval(function () { if (!paused) show(index + 1); }, 7500);
    }
    dots.forEach(function (d, n) { d.addEventListener("click", function () { show(n); }); });
    hero.addEventListener("mouseenter", function () { paused = true; });
    hero.addEventListener("mouseleave", function () { paused = false; });
    hero.addEventListener("focusin", function () { paused = true; });
    hero.addEventListener("focusout", function () { paused = false; });
    show(0);
    start();
  }

  /* ------------------------------------------------------------
     Home grids
     ------------------------------------------------------------ */
  function initHome() {
    var featuredEl = document.querySelector("[data-featured-grid]");
    if (featuredEl) {
      var featured = ratedProducts.filter(function (p) { return p.featured; }).slice(0, 4);
      featuredEl.querySelectorAll("[data-js-card]").forEach(function (n) { n.remove(); });
      featuredEl.insertAdjacentHTML("afterbegin", featured.map(function (p) { return cardHTML(p); }).join(""));
    }
    var freshEl = document.querySelector("[data-home-new]");
    if (freshEl) {
      freshEl.innerHTML = ratedProducts.filter(function (p) { return p.newArrival; })
        .sort(function (a, b) { return new Date(b.createdAt) - new Date(a.createdAt); })
        .slice(0, 4).map(function (p) { return cardHTML(p); }).join("");
    }
    var bestEl = document.querySelector("[data-home-best]");
    if (bestEl) {
      bestEl.innerHTML = ratedProducts.filter(function (p) { return p.bestSeller; })
        .sort(function (a, b) { return b.reviewCount - a.reviewCount; })
        .slice(0, 3).map(function (p) { return cardHTML(p); }).join("");
    }
  }

  /* ------------------------------------------------------------
     Catalogue page
     ------------------------------------------------------------ */
  var FILTER_LABELS = {
    category: "Category", price: "Price", color: "Colour", strap: "Strap",
    movement: "Movement", availability: "Availability", rating: "Rating", flag: "Collection", q: "Search"
  };
  var VALUE_LABELS = {
    "under-4500": "Under Rs 4,500", "4500-5999": "Rs 4,500 – 5,999",
    "6000-7999": "Rs 6,000 – 7,999", "over-8000": "Rs 8,000 & above"
  };

  function initCatalog() {
    var grid = document.querySelector("[data-product-grid]");
    if (!grid) return;

    var params = new URLSearchParams(location.search);
    var searchInput = document.querySelector('.catalog-search input[name="q"]');
    var sortSelect = document.querySelector("[data-sort-select]");
    var countEl = document.querySelector("[data-catalog-count]");
    var emptyEl = document.querySelector("[data-catalog-empty]");

    if (searchInput && params.get("q")) searchInput.value = params.get("q");
    if (sortSelect && params.get("sort")) sortSelect.value = params.get("sort");

    function syncInputsFromParams() {
      ["category", "color", "strap"].forEach(function (key) {
        var vals = listParam(params, key);
        document.querySelectorAll('input[data-filter="' + key + '"]').forEach(function (el) {
          el.checked = vals.indexOf(el.getAttribute("data-value")) !== -1;
        });
      });
      ["price", "movement", "rating"].forEach(function (key) {
        var val = params.get(key) || "";
        document.querySelectorAll('input[data-filter="' + key + '"]').forEach(function (el) {
          el.checked = val !== "" && el.getAttribute("data-value") === val;
        });
      });
      var avail = document.querySelector('input[data-filter="availability"]');
      if (avail) avail.checked = params.get("availability") === "in-stock";
      var flagVal = params.get("flag") || "";
      document.querySelectorAll('input[data-filter="flag"]').forEach(function (el) {
        el.checked = flagVal !== "" && el.getAttribute("data-value") === flagVal;
      });
    }

    function collectFilterParams() {
      var next = new URLSearchParams();
      var qVal = searchInput ? String(searchInput.value || "").trim() : "";
      if (qVal) next.set("q", qVal);

      ["category", "color", "strap"].forEach(function (key) {
        var vals = Array.prototype.slice.call(document.querySelectorAll('input[data-filter="' + key + '"]:checked'))
          .map(function (el) { return el.getAttribute("data-value"); }).filter(Boolean);
        if (vals.length) next.set(key, vals.join(","));
      });

      ["price", "movement", "rating"].forEach(function (key) {
        var checked = document.querySelector('input[data-filter="' + key + '"]:checked');
        if (checked && checked.getAttribute("data-value")) {
          next.set(key, checked.getAttribute("data-value"));
        }
      });

      if (document.querySelector('input[data-filter="availability"]:checked')) {
        next.set("availability", "in-stock");
      }

      var flagChecked = document.querySelector('input[data-filter="flag"]:checked');
      if (flagChecked) next.set("flag", flagChecked.getAttribute("data-value"));

      if (sortSelect && sortSelect.value && sortSelect.value !== "featured") {
        next.set("sort", sortSelect.value);
      }
      return next;
    }

    function render(activeParams) {
      var res = queryProducts(activeParams, 30);
      if (emptyEl) emptyEl.hidden = res.items.length > 0;
      grid.innerHTML = res.items.map(function (p) { return cardHTML(p); }).join("");
      if (countEl) countEl.innerHTML = "<strong>" + res.total + "</strong> watches";
    }

    syncInputsFromParams();
    render(params);

    document.addEventListener("change", function (e) {
      var target = e.target;
      if (!target) return;
      if (target.matches("[data-filter]") || target === sortSelect) {
        params = collectFilterParams();
        render(params);
      }
    });

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        params = collectFilterParams();
        render(params);
      });
    }
  }

  /* ------------------------------------------------------------
     Delegated Cart & Wishlist actions
     ------------------------------------------------------------ */
  function initActions() {
    document.addEventListener("click", function (e) {
      var wishBtn = e.target.closest("[data-wish]");
      if (wishBtn) {
        var wid = wishBtn.getAttribute("data-wish");
        var wp = findProduct(wid);
        if (wp) {
          toggleWishlist({
            productId: wp.id,
            slug: wp.slug,
            name: wp.name,
            price: wp.salePrice != null ? wp.salePrice : wp.price,
            image: wp.images[0]
          });
        }
        return;
      }

      var addBtn = e.target.closest("[data-add]");
      if (addBtn) {
        var pid = addBtn.getAttribute("data-add");
        var qty = Number(addBtn.getAttribute("data-qty") || 1) || 1;
        var p = findProduct(pid);
        if (p) {
          addToCart({
            productId: p.id,
            slug: p.slug,
            name: p.name,
            price: p.salePrice != null ? p.salePrice : p.price,
            image: p.images[0],
            sku: p.sku,
            stock: p.stock
          }, qty);
        }
      }
    });
  }

  syncBadges();
  initHeader();
  initSettingsLinks();
  initReveal();
  initHero();
  initHome();
  initCatalog();
  initActions();
  initProductSchemaIfNeeded();
})();