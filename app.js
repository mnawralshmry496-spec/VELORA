// بيانات البوكسين مؤقتة: حدّثي الأسماء والأسعار والصور بعد اعتماد المنتجين.
const products = [
  {
    id: 1,
    name: "بوكس VELORA 01",
    categoryName: "الإصدار الأول",
    description: "بوكس هدايا أنيق يحتوي على تيشيرت بتصميم الإصدار الأول وعطره الخاص، مع تغليف VELORA المميز.",
    contents: ["تيشيرت بتصميم VELORA 01", "عطر الإصدار الأول", "بوكس وتغليف داخلي", "بطاقة رسالة اختيارية"],
    price: 40000,
    images: [
      "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=1000&q=85"
    ],
    tag: "BOX 01",
    sizes: ["S", "M", "L", "XL"]
  },
  {
    id: 2,
    name: "بوكس VELORA 02",
    categoryName: "الإصدار الثاني",
    description: "إصدار مختلف يجمع تيشيرتاً بتصميم خاص مع عطر آخر، داخل بوكس وردي مرتب وجاهز للإهداء.",
    contents: ["تيشيرت بتصميم VELORA 02", "عطر الإصدار الثاني", "بوكس وتغليف داخلي", "بطاقة رسالة اختيارية"],
    price: 40000,
    images: [
      "https://images.unsplash.com/photo-1512909006721-3d6018887383?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=1000&q=85",
      "https://images.unsplash.com/photo-1513201099705-a9746e1e201f?auto=format&fit=crop&w=1000&q=85"
    ],
    tag: "BOX 02",
    sizes: ["S", "M", "L", "XL"]
  }
];

// رقم واتساب الحالي الموجود في موقعك، دون + أو مسافات.
const WHATSAPP_NUMBER = "9647746968898";
const CURRENCY = "د.ع";
const FREE_SHIPPING_LIMIT = 40000;
const SHIPPING_FEE = 5000;
const CART_STORAGE_KEY = "velora-box-cart";

const $ = id => document.getElementById(id);
const formatPrice = n => new Intl.NumberFormat("en-US").format(n) + " " + CURRENCY;
let cart = [];
let detailQuantity = 1;
const galleryIndexes = { 1: 0, 2: 0 };
let removeTimers = new Map();

// حمّل الصور مسبقاً حتى لا تختفي الصورة الحالية أثناء جلب الصورة التالية.
const imagePreloadCache = new Map();
function preloadGalleryImage(url) {
  if (!imagePreloadCache.has(url)) {
    const promise = new Promise(resolve => {
      const image = new Image();
      image.onload = () => resolve(true);
      image.onerror = () => resolve(false);
      image.src = url;
      if (image.complete && image.naturalWidth > 0) resolve(true);
    });
    imagePreloadCache.set(url, promise);
  }
  return imagePreloadCache.get(url);
}
products.forEach(product => product.images.forEach(preloadGalleryImage));


try {
  cart = JSON.parse(localStorage.getItem(CART_STORAGE_KEY) || "[]");
  if (!Array.isArray(cart)) cart = [];
} catch (error) {
  cart = [];
}
cart = cart.map((item, index) => ({
  ...item,
  qty: Math.max(1, Number(item.qty) || 1),
  cartId: item.cartId || `box-${item.id}-${index}`
})).filter(item => products.some(product => product.id === item.id));

function getSubtotal() {
  return cart.reduce((sum, item) => {
    const product = products.find(product => product.id === item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

function getShipping(subtotal = getSubtotal()) {
  if (!subtotal) return 0;
  return subtotal >= FREE_SHIPPING_LIMIT ? 0 : SHIPPING_FEE;
}

function renderProducts() {
  $("productGrid").innerHTML = products.map(product => {
    const index = galleryIndexes[product.id] || 0;
    return `
      <article class="product-card">
        <div class="product-image" onclick="openProduct(${product.id})" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openProduct(${product.id})}">
          <img id="productGalleryImage-${product.id}" src="${product.images[index]}" alt="${product.name} - صورة ${index + 1}" loading="lazy">
          <span class="product-tag">${product.tag}</span>
         
          <span class="gallery-count" id="productGalleryCount-${product.id}">${index + 1} / ${product.images.length}</span>
        </div>
        <div class="product-info"><div><h3>${product.name}</h3><p>${product.categoryName} · تيشيرت + عطر</p></div><span class="product-price">${formatPrice(product.price)}</span></div>
        <button class="quick-add" type="button" onclick="openProduct(${product.id})">اكتشفي محتويات البوكس <span aria-hidden="true">←</span></button>
      </article>`;
  }).join("");
}

function changeProductImage(id, direction, inModal = false) {
  const product = products.find(item => item.id === id);
  if (!product || product.images.length < 2) return;

  galleryIndexes[id] = ((galleryIndexes[id] || 0) + direction + product.images.length) % product.images.length;
  const targetIndex = galleryIndexes[id];
  const targetUrl = product.images[targetIndex];
  const image = inModal ? $("detailGalleryImage") : $(`productGalleryImage-${id}`);
  const count = inModal ? $("detailGalleryCount") : $(`productGalleryCount-${id}`);

  // حدّث رقم الصورة فوراً، واترك الصورة الحالية ظاهرة إلى أن تجهز التالية.
  if (count) count.textContent = `${targetIndex + 1} / ${product.images.length}`;
  if (!image) return;
  image.dataset.requestedImage = targetUrl;

  preloadGalleryImage(targetUrl).then(loaded => {
    // تجاهل أي تحميل قديم إذا ضغط المستخدم أكثر من مرة بسرعة.
    if (!loaded || image.dataset.requestedImage !== targetUrl) return;
    image.src = targetUrl;
    image.alt = `${product.name} - صورة ${targetIndex + 1}`;
  });
}

function openProduct(id) {
  const product = products.find(item => item.id === id);
  if (!product) return;
  detailQuantity = 1;
  const index = galleryIndexes[product.id] || 0;
  $("productModalBody").innerHTML = `
    <div class="product-detail">
      <div class="product-detail-media">
        <img id="detailGalleryImage" src="${product.images[index]}" alt="${product.name}">
        <span class="detail-tag">${product.tag}</span>
        <button class="gallery-arrow gallery-prev" type="button" aria-label="الصورة السابقة" onclick="changeProductImage(${product.id},-1,true)">‹</button>
        <button class="gallery-arrow gallery-next" type="button" aria-label="الصورة التالية" onclick="changeProductImage(${product.id},1,true)">›</button>
        <span class="gallery-count" id="detailGalleryCount">${index + 1} / ${product.images.length}</span>
      </div>
      <div class="product-detail-copy">
        <p class="eyebrow">${product.categoryName}</p>
        <h3>${product.name}</h3>
        <div class="detail-price">${formatPrice(product.price)}</div>
        <p>${product.description}</p>
        <div class="detail-divider"></div>
        <h4 class="contents-title">محتويات البوكس</h4>
        <ul class="contents-list">${product.contents.map(item => `<li>${item}</li>`).join("")}</ul>
        <label>مقاس التيشيرت<select id="detailSize">${product.sizes.map(size => `<option value="${size}">${size}</option>`).join("")}</select></label>
        <div class="detail-quantity"><span>الكمية</span><div class="detail-quantity-control"><button type="button" onclick="changeDetailQty(1)" aria-label="زيادة الكمية">+</button><span id="detailQty">1</span><button type="button" onclick="changeDetailQty(-1)" aria-label="تقليل الكمية">−</button></div></div>
        <button class="button button-dark full-button detail-add-button" onclick="addDetailToCart(${product.id})">أضيفي البوكس إلى السلة</button>
        <p class="detail-delivery">يمكنك إضافة رسالة خاصة عند إكمال الطلب إذا كان البوكس هدية.</p>
      </div>
    </div>`;
  $("productModal").classList.add("active");
  document.body.classList.add("modal-open");
}

function changeDetailQty(amount) {
  detailQuantity = Math.max(1, detailQuantity + amount);
  $("detailQty").textContent = detailQuantity;
}

function closeProduct() {
  $("productModal").classList.remove("active");
  document.body.classList.remove("modal-open");
}
$("productModalClose").addEventListener("click", closeProduct);

function addDetailToCart(id) {
  const size = $("detailSize").value;
  const key = `${id}-${size}`;
  const existing = cart.find(item => item.key === key);
  if (existing) existing.qty += detailQuantity;
  else cart.push({ id, qty: detailQuantity, size, key, cartId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}` });
  saveCart();
  closeProduct();
  openCart();
  $("cartOpen").classList.remove("bump");
  void $("cartOpen").offsetWidth;
  $("cartOpen").classList.add("bump");
}

function saveCart() {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = getSubtotal();
  const shipping = getShipping(subtotal);
  $("cartCount").textContent = count;
  $("drawerCount").textContent = count;
  $("cartSubtotal").textContent = formatPrice(subtotal);
  $("cartShipping").textContent = subtotal ? (shipping === 0 ? "مجاني" : formatPrice(shipping)) : "—";
  $("cartTotal").textContent = subtotal ? formatPrice(subtotal + shipping) : "—";

  if (!cart.length) {
    $("cartItems").innerHTML = `<div class="empty-cart"><span>♡</span><p>سلتك فارغة حالياً.</p><a href="#collection" id="emptyShop">اكتشفي البوكسات</a></div>`;
    $("shippingProgress").innerHTML = "اختاري أحد البوكسين لبدء طلبك.";
    $("emptyShop").addEventListener("click", closeCart);
    return;
  }

  $("cartItems").innerHTML = cart.map(item => {
    const product = products.find(entry => entry.id === item.id);
    if (!product) return "";
    return `<article class="cart-item" data-cart-id="${item.cartId}"><img src="${product.images[0]}" alt="${product.name}"><div class="cart-item-info"><h3>${product.name}</h3><p>مقاس التيشيرت: ${item.size}</p><p class="cart-unit-price">${formatPrice(product.price * item.qty)}</p><button class="remove-item" onclick="removeItem('${item.cartId}')">إزالة البوكس</button></div><div class="quantity-control"><button onclick="changeQty('${item.cartId}',1)" aria-label="زيادة">＋</button><span>${item.qty}</span><button onclick="changeQty('${item.cartId}',-1)" aria-label="تقليل">−</button></div></article>`;
  }).join("");

  if (subtotal >= FREE_SHIPPING_LIMIT) {
    $("shippingProgress").innerHTML = `<strong>حصلتِ على التوصيل المجاني.</strong><div class="shipping-progress-track"><div class="shipping-progress-fill" style="width:100%"></div></div>`;
  } else {
    const remaining = FREE_SHIPPING_LIMIT - subtotal;
    const progress = Math.min(100, subtotal / FREE_SHIPPING_LIMIT * 100);
    $("shippingProgress").innerHTML = `أضيفي بوكسات بقيمة <strong>${formatPrice(remaining)}</strong> لتحصلي على توصيل مجاني.<div class="shipping-progress-track"><div class="shipping-progress-fill" style="width:${progress}%"></div></div>`;
  }
}

function changeQty(id, delta) {
  const item = cart.find(entry => entry.cartId === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) return removeItem(id);
  saveCart();
}

function removeItem(id) {
  const element = [...$("cartItems").querySelectorAll(".cart-item")].find(item => item.dataset.cartId === id);
  if (!element) {
    cart = cart.filter(item => item.cartId !== id);
    saveCart();
    return;
  }
  element.classList.add("is-removing");
  const oldTimer = removeTimers.get(id);
  if (oldTimer) clearTimeout(oldTimer);
  const timer = setTimeout(() => {
    cart = cart.filter(item => item.cartId !== id);
    removeTimers.delete(id);
    saveCart();
  }, 250);
  removeTimers.set(id, timer);
}

function openCart() {
  $("overlay").classList.add("active");
  $("cartDrawer").classList.add("active");
  $("cartDrawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("drawer-open");
}
function closeCart() {
  $("overlay").classList.remove("active");
  $("cartDrawer").classList.remove("active");
  $("cartDrawer").setAttribute("aria-hidden", "true");
  document.body.classList.remove("drawer-open");
}
$("cartOpen").addEventListener("click", openCart);
$("cartClose").addEventListener("click", closeCart);
$("overlay").addEventListener("click", closeCart);

$("checkoutOpen").addEventListener("click", () => {
  if (!cart.length) return alert("اختاري بوكساً أولاً.");
  closeCart();
  $("checkoutModal").classList.add("active");
  document.body.classList.add("modal-open");
  $("orderResult").hidden = true;
  $("checkoutForm").hidden = false;
});
$("checkoutClose").addEventListener("click", () => {
  $("checkoutModal").classList.remove("active");
  document.body.classList.remove("modal-open");
});

$("checkoutForm").addEventListener("submit", event => {
  event.preventDefault();
  const data = new FormData(event.target);
  const subtotal = getSubtotal();
  const shipping = getShipping(subtotal);
  const lines = cart.map((item, index) => {
    const product = products.find(entry => entry.id === item.id);
    return `${index + 1}) ${product ? product.name : "بوكس"}\nمقاس التيشيرت: ${item.size}\nالكمية: ${item.qty}`;
  }).join("\n\n");
  const priceLines = cart.map(item => {
    const product = products.find(entry => entry.id === item.id);
    return `• ${product ? product.name : "بوكس"} × ${item.qty} — ${formatPrice(product ? product.price * item.qty : 0)}`;
  }).join("\n");
  const giftMessage = String(data.get("giftMessage") || "").trim();
  $("orderText").value = `*طلب جديد — VELORA*\n━━━━━━━━━━━━━━━━━━\n*بيانات الزبونة*\nالاسم: ${data.get("name")}\nالهاتف: ${data.get("phone")}\nالمنطقة: ${data.get("area")}\nالعنوان: ${data.get("address")}\n\n*البوكسات المطلوبة*\n${lines}\n\n*تفاصيل الأسعار*\n${priceLines}\nقيمة البوكسات: ${formatPrice(subtotal)}\nالتوصيل: ${shipping === 0 ? "مجاني" : formatPrice(shipping)}\n*الإجمالي: ${formatPrice(subtotal + shipping)}*\n\n*رسالة الهدية*\n${giftMessage || "لا توجد رسالة مضافة"}\n\nيرجى تأكيد توفر البوكس وموعد التوصيل.\nشكراً لاختياركم VELORA.`;
  $("checkoutForm").hidden = true;
  $("orderResult").hidden = false;
});

$("copyOrder").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText($("orderText").value); }
  catch (error) { $("orderText").select(); document.execCommand("copy"); }
  $("copyOrder").textContent = "تم النسخ ✓";
});
$("sendWhatsApp").addEventListener("click", () => {
  if (!WHATSAPP_NUMBER || WHATSAPP_NUMBER.includes("X")) return alert("أضيفي رقم واتساب البراند في app.js.");
  window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent($("orderText").value)}`, "_blank", "noopener,noreferrer");
});

$("menuToggle").addEventListener("click", () => {
  const isOpen = $("mainNav").classList.toggle("open");
  $("menuToggle").setAttribute("aria-expanded", String(isOpen));
});
$("mainNav").querySelectorAll("a").forEach(link => link.addEventListener("click", () => {
  $("mainNav").classList.remove("open");
  $("menuToggle").setAttribute("aria-expanded", "false");
}));
document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeCart(); closeProduct();
    $("checkoutModal").classList.remove("active");
    document.body.classList.remove("modal-open");
    $("mainNav").classList.remove("open");
    $("menuToggle").setAttribute("aria-expanded", "false");
  }
});
document.querySelectorAll(".faq-item").forEach(item => item.addEventListener("toggle", () => {
  if (item.open) document.querySelectorAll(".faq-item").forEach(other => { if (other !== item) other.open = false; });
}));
$("year").textContent = new Date().getFullYear();
renderProducts();
renderCart();
