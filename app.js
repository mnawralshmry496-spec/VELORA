// بيانات تجريبية — استبدل الصور والوصف بمنتجات VELORA الحقيقية.
const products = [
  {id:1,name:"تيشيرت VELORA 01",category:"shirts",categoryName:"تيشيرتات",description:"تيشيرت من المجموعة الأولى. أضف تفاصيل القماش والقصة بعد اعتماد المنتج.",price:15000,image:"https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=85",tag:"NEW",sizes:["S","M","L","XL"],colors:["أبيض","أسود"]},
  {id:2,name:"تيشيرت VELORA 02",category:"shirts",categoryName:"تيشيرتات",description:"قطعة بتصميم بسيط من مجموعة VELORA الأولى.",price:15000,image:"https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=900&q=85",tag:"LIMITED",sizes:["S","M","L","XL"],colors:["أبيض","أسود"]},
  {id:3,name:"تيشيرت VELORA 03",category:"shirts",categoryName:"تيشيرتات",description:"أضف تفاصيل الخامة والقياس والعناية بالقطعة.",price:15000,image:"https://images.unsplash.com/photo-1523398002811-999ca8dec234?auto=format&fit=crop&w=900&q=85",tag:"NEW",sizes:["S","M","L","XL"],colors:["أبيض","أسود"]},
  {id:4,name:"عطر VELORA 01",category:"perfumes",categoryName:"عطور",description:"عطر من مجموعة VELORA. أضف الحجم والنفحات العطرية.",price:25000,image:"https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=900&q=85",tag:"NEW",sizes:["30 مل","50 مل","100 مل"],colors:["حسب التوفر"]},
  {id:5,name:"عطر VELORA 02",category:"perfumes",categoryName:"عطور",description:"أضف وصف الرائحة والمكونات والحجم.",price:25000,image:"https://images.unsplash.com/photo-1541643600914-78b084683601?auto=format&fit=crop&w=900&q=85",tag:"NEW",sizes:["30 مل","50 مل","100 مل"],colors:["حسب التوفر"]}
];

// ضع رقم واتسابك الدولي دون + أو مسافات.
const WHATSAPP_NUMBER = "9647746968898";
const CURRENCY = "د.ع";
const FREE_SHIPPING_LIMIT = 40000;
const SHIPPING_FEE = 5000; // عدّلها إذا تغيّرت أجرة التوصيل للطلبات الأقل من حد المجاني.

const $ = id => document.getElementById(id);
const formatPrice = n => new Intl.NumberFormat("en-US").format(n) + " " + CURRENCY;

let activeCategory = "all";
let cart = [];
let detailQuantity = 1;
let removeTimers = new Map();

try {
  cart = JSON.parse(localStorage.getItem("velora-cart") || "[]");
  if (!Array.isArray(cart)) cart = [];
} catch (e) {
  cart = [];
}
cart = cart.map((x, i) => ({
  ...x,
  qty: Math.max(1, Number(x.qty) || 1),
  cartId: x.cartId || `old-${x.id}-${i}`
}));

function getSubtotal() {
  return cart.reduce((sum, item) => {
    const product = products.find(p => p.id === item.id);
    return sum + (product ? product.price * item.qty : 0);
  }, 0);
}

function getShipping(subtotal = getSubtotal()) {
  if (!subtotal) return 0;
  return subtotal > FREE_SHIPPING_LIMIT ? 0 : SHIPPING_FEE;
}

function renderProducts() {
  const list = activeCategory === "all"
    ? products
    : products.filter(p => p.category === activeCategory);

  $("productGrid").innerHTML = list.map(p => `
    <article class="product-card">
      <div class="product-image" onclick="openProduct(${p.id})" role="button" tabindex="0" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();openProduct(${p.id})}">
        <img src="${p.image}" alt="${p.name}" loading="lazy">
        <span class="product-tag">${p.tag}</span>
        <button class="quick-add" onclick="event.stopPropagation();openProduct(${p.id})">اختر القياس ＋</button>
      </div>
      <div class="product-info">
        <div><h3>${p.name}</h3><p>${p.categoryName}</p></div>
        <span class="product-price">${formatPrice(p.price)}</span>
      </div>
    </article>
  `).join("");
}

$("categoryFilters").querySelectorAll("button").forEach(button => {
  button.addEventListener("click", () => {
    activeCategory = button.dataset.category;
    $("categoryFilters").querySelectorAll("button").forEach(item => {
      item.classList.toggle("active", item === button);
    });
    renderProducts();
  });
});

function openProduct(id) {
  const product = products.find(p => p.id === id);
  if (!product) return;

  detailQuantity = 1;
  $("productModalBody").innerHTML = `
    <div class="product-detail">
      <div class="product-detail-media">
        <img src="${product.image}" alt="${product.name}">
        <span class="detail-tag">${product.tag}</span>
      </div>
      <div class="product-detail-copy">
        <p class="eyebrow">${product.categoryName}</p>
        <h3>${product.name}</h3>
        <div class="detail-price">${formatPrice(product.price)}</div>
        <p>${product.description}</p>
        <div class="detail-divider"></div>
        <label>المقاس / الحجم
          <select id="detailSize">${product.sizes.map(size => `<option>${size}</option>`).join("")}</select>
        </label>
        <label>اللون
          <select id="detailColor">${product.colors.map(color => `<option>${color}</option>`).join("")}</select>
        </label>
        <div class="detail-quantity">
          <span>الكمية</span>
          <div class="detail-quantity-control">
            <button type="button" onclick="changeDetailQty(1)" aria-label="زيادة الكمية">+</button>
            <span id="detailQty">1</span>
            <button type="button" onclick="changeDetailQty(-1)" aria-label="تقليل الكمية">−</button>
          </div>
        </div>
        <button class="button button-dark full-button detail-add-button" onclick="addDetailToCart(${product.id})">أضف إلى السلة</button>
        <p class="detail-delivery">✧ توصيل مجاني للطلبات التي تتجاوز 40,000 د.ع</p>
      </div>
    </div>
  `;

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
  const color = $("detailColor").value;
  const key = `${id}-${size}-${color}`;
  const existing = cart.find(item => item.key === key);

  if (existing) {
    existing.qty += detailQuantity;
  } else {
    cart.push({
      id,
      qty: detailQuantity,
      size,
      color,
      key,
      cartId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    });
  }

  saveCart();
  closeProduct();
  openCart();
  $("cartOpen").classList.remove("bump");
  void $("cartOpen").offsetWidth;
  $("cartOpen").classList.add("bump");
}

function saveCart() {
  localStorage.setItem("velora-cart", JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = getSubtotal();
  const shipping = getShipping(subtotal);
  const total = subtotal + shipping;

  $("cartCount").textContent = count;
  $("drawerCount").textContent = count;
  $("cartSubtotal").textContent = formatPrice(subtotal);
  $("cartShipping").textContent = subtotal
    ? (shipping === 0 ? "مجاني" : formatPrice(shipping))
    : "—";
  $("cartTotal").textContent = subtotal ? formatPrice(total) : "—";

  if (!cart.length) {
    $("cartItems").innerHTML = `
      <div class="empty-cart">
        <span>♡</span>
        <p>سلتك فارغة حالياً.</p>
        <a href="#collection" id="emptyShop">اكتشف المجموعة</a>
      </div>
    `;
    $("shippingProgress").innerHTML = "أضيفي منتجات إلى سلتك لعرض عروض التوصيل.";
    const emptyShop = $("emptyShop");
    emptyShop.addEventListener("click", closeCart);
    return;
  }

  $("cartItems").innerHTML = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    if (!product) return "";
    return `
      <article class="cart-item" data-cart-id="${item.cartId}">
        <img src="${product.image}" alt="${product.name}">
        <div class="cart-item-info">
          <h3>${product.name}</h3>
          <p>${item.size || "غير محدد"} · ${item.color || "غير محدد"}</p>
          <p class="cart-unit-price">${formatPrice(product.price * item.qty)}</p>
          <button class="remove-item" onclick="removeItem('${item.cartId}')">إزالة المنتج</button>
        </div>
        <div class="quantity-control">
          <button onclick="changeQty('${item.cartId}',1)" aria-label="زيادة">＋</button>
          <span>${item.qty}</span>
          <button onclick="changeQty('${item.cartId}',-1)" aria-label="تقليل">−</button>
        </div>
      </article>
    `;
  }).join("");

  if (subtotal > FREE_SHIPPING_LIMIT) {
    $("shippingProgress").innerHTML = `
      <strong>مبروك! حصلتِ على التوصيل المجاني.</strong>
      <div class="shipping-progress-track"><div class="shipping-progress-fill" style="width:100%"></div></div>
    `;
  } else {
    const remaining = FREE_SHIPPING_LIMIT - subtotal;
    const progress = Math.min(100, (subtotal / FREE_SHIPPING_LIMIT) * 100);
    $("shippingProgress").innerHTML = `
      أضيفي منتجات بقيمة <strong>${formatPrice(remaining)}</strong> لتحصلي على توصيل مجاني.
      <div class="shipping-progress-track"><div class="shipping-progress-fill" style="width:${progress}%"></div></div>
    `;
  }
}

function changeQty(id, delta) {
  const item = cart.find(x => x.cartId === id);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    removeItem(id);
    return;
  }
  saveCart();
}

function removeItem(id) {
  const element = [...$("cartItems").querySelectorAll(".cart-item")]
    .find(item => item.dataset.cartId === id);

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
  if (!cart.length) {
    alert("أضف منتجاً إلى السلة أولاً.");
    return;
  }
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
  const total = subtotal + shipping;

  const lines = cart.map((item, index) => {
    const product = products.find(p => p.id === item.id);
    return `${index + 1}) ${product ? product.name : "منتج"}\nالمقاس/الحجم: ${item.size || "غير محدد"}\nاللون: ${item.color || "غير محدد"}\nالكمية: ${item.qty}`;
  }).join("\n\n");

  const priceLines = cart.map(item => {
    const product = products.find(p => p.id === item.id);
    return `• ${product ? product.name : "منتج"} × ${item.qty} — ${formatPrice(product ? product.price * item.qty : 0)}`;
  }).join("\n");

  $("orderText").value =
`*طلب جديد — VELORA*
━━━━━━━━━━━━━━━━━━
*بيانات الزبون*
الاسم: ${data.get("name")}
الهاتف: ${data.get("phone")}
المنطقة: ${data.get("area")}
العنوان: ${data.get("address")}

*المنتجات*
${lines}

*تفاصيل الأسعار*
${priceLines}
قيمة المنتجات: ${formatPrice(subtotal)}
التوصيل: ${shipping === 0 ? "مجاني" : formatPrice(shipping)}
*الإجمالي النهائي: ${formatPrice(total)}*

التوصيل داخل مدينة الموصل.
شكراً لاختياركم VELORA.`;

  $("checkoutForm").hidden = true;
  $("orderResult").hidden = false;
});

$("copyOrder").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText($("orderText").value);
  } catch (error) {
    $("orderText").select();
    document.execCommand("copy");
  }
  $("copyOrder").textContent = "تم النسخ ✓";
});

$("sendWhatsApp").addEventListener("click", () => {
  if (WHATSAPP_NUMBER.includes("X")) {
    alert("استبدل WHATSAPP_NUMBER في app.js برقم واتساب البراند.");
    return;
  }
  window.open(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent($("orderText").value)}`,
    "_blank",
    "noopener,noreferrer"
  );
});

$("menuToggle").addEventListener("click", () => {
  const isOpen = $("mainNav").classList.toggle("open");
  $("menuToggle").setAttribute("aria-expanded", String(isOpen));
});

$("mainNav").querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    $("mainNav").classList.remove("open");
    $("menuToggle").setAttribute("aria-expanded", "false");
  });
});

document.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    closeCart();
    closeProduct();
    $("checkoutModal").classList.remove("active");
    document.body.classList.remove("modal-open");
    $("mainNav").classList.remove("open");
    $("menuToggle").setAttribute("aria-expanded", "false");
  }
});

// فتح سؤال واحد في كل مرة لتقليل طول القسم.
document.querySelectorAll(".faq-item").forEach(item => {
  item.addEventListener("toggle", () => {
    if (item.open) {
      document.querySelectorAll(".faq-item").forEach(other => {
        if (other !== item) other.open = false;
      });
    }
  });
});

$("year").textContent = new Date().getFullYear();
renderProducts();
renderCart();
