(function () {
  const store = window.Storefront;
  const cartItems = document.querySelector(".cart-items");
  const cartHeader = document.querySelector(".cart_header");
  const emptyState = document.querySelector(".cart_empty");
  const itemCount = document.querySelector(".cart_item_count");
  const subtotal = document.querySelector(".cart_subtotal");
  const total = document.querySelector(".cart_total_amount");
  const hamburger = document.querySelector(".hamburger");
  const mobileNav = document.querySelector(".mobile_nav");
  const searchForm = document.querySelector(".nav_form");

  function showMessage(message) {
    let toast = document.querySelector(".store_toast");
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "store_toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add("store_toast_visible");
    window.clearTimeout(showMessage.timeout);
    showMessage.timeout = window.setTimeout(
      () => toast.classList.remove("store_toast_visible"),
      2600
    );
  }

  function updateCartBadge(cart) {
    const link = document.querySelector(".nav_cart_link");
    if (!link) return;
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    let badge = link.querySelector(".cart_badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "cart_badge";
      link.appendChild(badge);
    }
    badge.textContent = String(count);
    badge.hidden = count === 0;
    link.setAttribute(
      "aria-label",
      count === 1 ? "Shopping cart, 1 item" : `Shopping cart, ${count} items`
    );
  }

  function makeCell(className, label, content) {
    const cell = document.createElement("div");
    cell.className = className;
    cell.dataset.label = label;
    if (content instanceof Node) cell.appendChild(content);
    else cell.textContent = content;
    return cell;
  }

  function renderCart() {
    const cart = store.getCart();
    cartItems.replaceChildren();
    let totalItems = 0;
    let cartSubtotal = 0;

    cart.forEach((item) => {
      totalItems += item.quantity;
      cartSubtotal += item.price * item.quantity;

      const row = document.createElement("article");
      row.className = "cart_item";
      row.dataset.id = item.id;

      const image = document.createElement("img");
      image.className = "cart_img";
      image.src = item.image;
      image.alt = item.title;

      const title = document.createElement("div");
      title.className = "cart_title";
      title.textContent = item.title;
      const product = document.createElement("div");
      product.className = "cart_product";
      product.append(image, title);

      const quantity = document.createElement("input");
      quantity.className = "cart_quantity";
      quantity.type = "number";
      quantity.min = "1";
      quantity.step = "1";
      quantity.value = String(item.quantity);
      quantity.setAttribute("aria-label", `Quantity for ${item.title}`);

      const removeButton = document.createElement("button");
      removeButton.className = "cart_delete";
      removeButton.type = "button";
      removeButton.textContent = "Remove";
      removeButton.setAttribute("aria-label", `Remove ${item.title} from cart`);

      row.append(
        makeCell("cart_id", "Product ID", item.id),
        makeCell("cart_product_cell", "Product", product),
        makeCell("cart_quantity_cell", "Quantity", quantity),
        makeCell("cart_price", "Price", store.formatMoney(item.price)),
        makeCell("cart_line_total", "Total", store.formatMoney(item.price * item.quantity)),
        makeCell("cart_action", "Action", removeButton)
      );
      cartItems.appendChild(row);
    });

    const hasItems = cart.length > 0;
    cartHeader.hidden = !hasItems;
    emptyState.hidden = hasItems;
    itemCount.textContent = `${totalItems} item${totalItems === 1 ? "" : "s"}`;
    subtotal.textContent = store.formatMoney(cartSubtotal);
    total.textContent = store.formatMoney(cartSubtotal);
    updateCartBadge(cart);
  }

  cartItems.addEventListener("click", (event) => {
    const removeButton = event.target.closest(".cart_delete");
    if (!removeButton) return;
    const row = removeButton.closest(".cart_item");
    const cart = store.getCart().filter((item) => item.id !== row.dataset.id);
    try {
      store.saveCart(cart);
      renderCart();
      showMessage("Product removed from your cart.");
    } catch (error) {
      console.error("Unable to update the shopping cart.", error);
      showMessage("Your cart could not be updated. Check your browser storage settings.");
    }
  });

  cartItems.addEventListener("change", (event) => {
    if (!event.target.matches(".cart_quantity")) return;
    const row = event.target.closest(".cart_item");
    const quantity = Number(event.target.value);
    const savedItem = store.getCart().find((item) => item.id === row.dataset.id);
    if (!savedItem) {
      renderCart();
      return;
    }
    if (!Number.isInteger(quantity) || quantity < 1) {
      event.target.value = String(savedItem.quantity);
      showMessage("Enter a quantity of at least 1.");
      return;
    }

    try {
      const cart = store.getCart();
      const item = cart.find((entry) => entry.id === row.dataset.id);
      if (!item) return;
      item.quantity = quantity;
      store.saveCart(cart);
      renderCart();
    } catch (error) {
      console.error("Unable to update product quantity.", error);
      showMessage("Your cart could not be updated. Check your browser storage settings.");
    }
  });

  window.addEventListener("storage", renderCart);
  window.addEventListener("store:error", (event) => showMessage(event.detail));
  if (hamburger && mobileNav) {
    hamburger.addEventListener("click", () => {
      const isExpanded = hamburger.getAttribute("aria-expanded") === "true";
      hamburger.setAttribute("aria-expanded", String(!isExpanded));
      mobileNav.classList.toggle("mobile_nav_hide", isExpanded);
    });
    mobileNav.addEventListener("click", (event) => {
      if (event.target.closest("a")) {
        mobileNav.classList.add("mobile_nav_hide");
        hamburger.setAttribute("aria-expanded", "false");
      }
    });
  }
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const query = searchForm.querySelector(".nav_input").value.trim();
    window.location.href = `./index.html?search=${encodeURIComponent(query)}`;
  });
  document.addEventListener("click", (event) => {
    if (!event.target.closest(".signup_link")) return;
    event.preventDefault();
    showMessage("Account creation needs a connected authentication service.");
  });
  renderCart();
})();
