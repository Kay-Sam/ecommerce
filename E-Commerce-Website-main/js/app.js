(function () {
  const store = window.Storefront;
  const catalog = document.querySelector("#product-catalog");
  const catalogSection = catalog ? catalog.closest(".section") : null;
  const catalogTitle = catalogSection
    ? catalogSection.querySelector(".section_title")
    : null;
  const originalCatalogTitle = catalogTitle ? catalogTitle.textContent : "";
  const searchForm = document.querySelector(".nav_form");
  const searchInput = document.querySelector(".nav_input");
  const wishlistButton = document.querySelector(".nav_heart_button");
  const hamburger = document.querySelector(".hamburger");
  const mobileNav = document.querySelector(".mobile_nav");
  const productCategories = {
    1: ["Gaming"],
    2: ["Computers"],
    3: ["Gaming", "Computers"],
    4: ["Home & Lifestyle"],
    5: ["Woman's Fashion"],
    6: ["Computers"],
    7: ["Woman's Fashion"],
    8: ["Home & Lifestyle"],
    9: ["Groceries & Pets"],
    10: ["Electronics", "Cameras"],
    11: ["Computers"],
    12: ["Baby's & Toys"],
    13: ["Sports & Outdoor"],
    14: ["Gaming"],
    15: ["Men's Fashion"],
    16: ["Health & Beauty"],
  };
  const productNames = {
    9: "Breed Dry Dog Food",
    10: "CANON EOS DSLR Camera",
    11: "ASUS FHD Gaming Laptop",
    12: "Kids Electric Car",
    13: "Jr. Zoom Soccer Cleats",
    14: "GP11 Shooter USB Gamepad",
    15: "Quilted Satin Jacket",
    16: "Curology Product Set",
  };
  const categoryAliases = {
    "woman's fashion": "Woman's Fashion",
    "men's fashion": "Men's Fashion",
    electronics: "Electronics",
    "home & lifestyle": "Home & Lifestyle",
    medicine: "Health & Beauty",
    "sports & outdoor": "Sports & Outdoor",
    "baby's & toys": "Baby's & Toys",
    "groceries & pets": "Groceries & Pets",
    "health & beauty": "Health & Beauty",
    cameras: "Cameras",
    computers: "Computers",
    gaming: "Gaming",
    headphones: "Headphones",
    phones: "Phones",
    watches: "Watches",
  };
  let activeCategory = "";
  let wishlistOnly = false;
  let wishlistGrid;
  let resultStatus;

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

  function normalize(value) {
    return value
      .toLocaleLowerCase()
      .replace(/[’‘]/g, "'")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function updateCartCount() {
    const count = store
      .getCart()
      .reduce((total, item) => total + item.quantity, 0);
    const cartLink = document.querySelector(".nav_cart_link");
    if (!cartLink) return;

    let badge = cartLink.querySelector(".cart_badge");
    if (!badge) {
      badge = document.createElement("span");
      badge.className = "cart_badge";
      cartLink.appendChild(badge);
    }
    badge.textContent = String(count);
    badge.hidden = count === 0;
    cartLink.setAttribute(
      "aria-label",
      count === 1 ? "Shopping cart, 1 item" : `Shopping cart, ${count} items`
    );
  }

  function hydrateProducts() {
    document.querySelectorAll(".card").forEach((card) => {
      const image = card.querySelector(".card_img");
      const title = card.querySelector(".card_title");
      const price = card.querySelector(".card_price");
      if (!image || !title || !price) return;

      const match = image.getAttribute("src").match(/item-(\d+)\.png$/);
      if (!match) return;
      const id = match[1];
      const productName = productNames[id];
      if (productName && title.textContent.trim() === "HAVIT HV-G92 Gamepad") {
        title.textContent = productName;
      }

      const numericPrice = Number(price.textContent.replace(/[^\d.]/g, ""));
      if (!Number.isFinite(numericPrice) || numericPrice <= 0) return;

      card.dataset.productId = `item-${id}`;
      card.dataset.category = (productCategories[id] || []).join("|");
      image.alt = title.textContent.trim();

      const addButton = card.querySelector(".add_to_cart");
      const button = addButton || document.createElement("button");
      button.type = "button";
      button.classList.add("add_to_cart");
      button.dataset.id = `item-${id}`;
      button.dataset.title = title.textContent.trim();
      button.dataset.image = image.getAttribute("src");
      button.dataset.price = String(numericPrice);
      button.textContent = "Add to Cart";
      if (!addButton) card.querySelector(".card_body").appendChild(button);

      const icons = card.querySelectorAll(".card_top_icon");
      icons.forEach((icon, index) => {
        icon.setAttribute("role", "button");
        icon.setAttribute("tabindex", "0");
        icon.setAttribute(
          "aria-label",
          index === 0 ? `Add ${title.textContent.trim()} to wishlist` : `View ${title.textContent.trim()}`
        );
        if (index === 0) {
          icon.setAttribute("aria-pressed", "false");
          icon.classList.add("wishlist_toggle");
        } else {
          icon.classList.add("product_preview");
        }
      });
    });

    if (catalog) {
      wishlistGrid = document.createElement("div");
      wishlistGrid.className = "products wishlist_products";
      wishlistGrid.hidden = true;
      catalog.after(wishlistGrid);

      resultStatus = document.createElement("p");
      resultStatus.className = "store_results";
      resultStatus.setAttribute("role", "status");
      resultStatus.setAttribute("aria-live", "polite");
      wishlistGrid.after(resultStatus);
    }
    document.querySelectorAll(".category").forEach((category) => {
      category.setAttribute("role", "button");
      category.setAttribute("tabindex", "0");
      category.setAttribute(
        "aria-label",
        `Browse ${category.querySelector(".category_name").textContent.trim()}`
      );
    });
    syncWishlistIcons();
  }

  function syncWishlistIcons() {
    const savedIds = new Set(store.getWishlist());
    document.querySelectorAll(".card").forEach((card) => {
      const icon = card.querySelector(".wishlist_toggle");
      if (!icon) return;
      const isSaved = savedIds.has(card.dataset.productId);
      icon.setAttribute("aria-pressed", String(isSaved));
      icon.setAttribute(
        "aria-label",
        `${isSaved ? "Remove" : "Add"} ${card.querySelector(".card_title").textContent.trim()} ${isSaved ? "from" : "to"} wishlist`
      );
    });
  }

  function applyFilters(shouldScroll) {
    if (!catalog) return;
    const query = normalize(searchInput ? searchInput.value.trim() : "");
    const savedIds = new Set(store.getWishlist());
    const category = normalize(activeCategory);
    let visibleCount = 0;

    if (wishlistOnly) {
      const sourceCards = new Map();
      document.querySelectorAll(".card").forEach((card) => {
        if (wishlistGrid.contains(card)) return;
        if (!sourceCards.has(card.dataset.productId)) {
          sourceCards.set(card.dataset.productId, card);
        }
      });

      const wishlistCards = [];
      savedIds.forEach((id) => {
        const source = sourceCards.get(id);
        if (!source) return;
        const copy = source.cloneNode(true);
        copy.hidden = false;
        wishlistCards.push(copy);
      });
      wishlistGrid.replaceChildren(...wishlistCards);
      catalog.hidden = true;
      wishlistGrid.hidden = false;
      if (catalogTitle) catalogTitle.textContent = "Your Wishlist";
      document.querySelector(".header").hidden = true;
      document.querySelectorAll("body > section").forEach((section) => {
        section.hidden = !section.contains(catalogSection);
      });
      visibleCount = wishlistCards.length;
      if (resultStatus) {
        resultStatus.textContent = visibleCount === 0
          ? "Your wishlist is empty. Save products with the heart icon."
          : `${visibleCount} saved product${visibleCount === 1 ? "" : "s"}`;
      }
      updateCartCount();
      syncWishlistIcons();
      if (shouldScroll) {
        wishlistGrid.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }

    wishlistGrid.hidden = true;
    catalog.hidden = false;
    if (catalogTitle) catalogTitle.textContent = originalCatalogTitle;
    const header = document.querySelector(".header");
    if (header) header.hidden = false;
    document.querySelectorAll("body > section").forEach((section) => {
      section.hidden = false;
    });

    catalog.querySelectorAll(".card").forEach((card) => {
      const title = normalize(card.querySelector(".card_title").textContent);
      const id = card.dataset.productId.replace("item-", "");
      const categories = (productCategories[id] || []).map(normalize);
      const matchesQuery = !query || title.includes(query);
      const matchesCategory =
        !category ||
        categories.some((value) => value === category) ||
        (category === "cameras" && categories.includes("electronics"));
      const matchesWishlist =
        !wishlistOnly || savedIds.has(card.dataset.productId);
      const isVisible = matchesQuery && matchesCategory && matchesWishlist;
      card.hidden = !isVisible;
      if (isVisible) visibleCount += 1;
    });

    if (resultStatus) {
      if (visibleCount === 0) {
        resultStatus.textContent = "No products match your search. Try another term or category.";
      } else {
        resultStatus.textContent = `${visibleCount} product${visibleCount === 1 ? "" : "s"} found`;
      }
    }
    updateCartCount();
    syncWishlistIcons();

    if (shouldScroll) {
      catalog.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function setCategory(label, shouldScroll) {
    const normalizedLabel = normalize(label.trim());
    activeCategory = categoryAliases[normalizedLabel] || label.trim();
    wishlistOnly = false;
    if (searchInput) searchInput.value = "";
    if (wishlistButton) wishlistButton.setAttribute("aria-pressed", "false");
    applyFilters(shouldScroll);
  }

  function addProductToCart(button) {
    const product = {
      id: button.dataset.id,
      title: button.dataset.title,
      image: button.dataset.image,
      price: Number(button.dataset.price),
    };
    if (
      !product.id ||
      !product.title ||
      !product.image ||
      !Number.isFinite(product.price) ||
      product.price <= 0
    ) {
      showMessage("This product could not be added. Please refresh and try again.");
      return;
    }

    try {
      const cart = store.getCart();
      const existing = cart.find((item) => item.id === product.id);
      if (existing) {
        existing.quantity += 1;
      } else {
        cart.push({ ...product, quantity: 1 });
      }
      store.saveCart(cart);
      updateCartCount();
      showMessage(`${product.title} added to your cart.`);
    } catch (error) {
      console.error("Unable to save the shopping cart.", error);
      showMessage("Your cart could not be saved. Check your browser storage settings.");
    }
  }

  function toggleWishlist(card) {
    const id = card.dataset.productId;
    const productTitle = card.querySelector(".card_title").textContent.trim();
    const wishlist = store.getWishlist();
    const index = wishlist.indexOf(id);

    try {
      if (index >= 0) {
        wishlist.splice(index, 1);
        showMessage(`${productTitle} removed from your wishlist.`);
      } else {
        wishlist.push(id);
        showMessage(`${productTitle} saved to your wishlist.`);
      }
      store.saveWishlist(wishlist);
      applyFilters(false);
    } catch (error) {
      console.error("Unable to save the wishlist.", error);
      showMessage("Your wishlist could not be saved. Check your browser storage settings.");
    }
  }

  function openProductPreview(card) {
    let dialog = document.querySelector(".product_dialog");
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "product_dialog";
      document.body.appendChild(dialog);
    }
    dialog.replaceChildren();

    const closeButton = document.createElement("button");
    closeButton.className = "product_dialog_close";
    closeButton.type = "button";
    closeButton.setAttribute("aria-label", "Close product details");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", () => dialog.close());

    const image = document.createElement("img");
    image.src = card.querySelector(".card_img").src;
    image.alt = card.querySelector(".card_title").textContent.trim();

    const title = document.createElement("h2");
    title.textContent = card.querySelector(".card_title").textContent.trim();

    const price = document.createElement("p");
    price.className = "card_price";
    price.textContent = card.querySelector(".card_price").textContent.trim();

    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "add_to_cart";
    addButton.textContent = "Add to Cart";
    Object.assign(addButton.dataset, {
      id: card.dataset.productId,
      title: title.textContent,
      image: card.querySelector(".card_img").getAttribute("src"),
      price: String(Number(price.textContent.replace(/[^\d.]/g, ""))),
    });
    dialog.append(closeButton, image, title, price, addButton);
    if (typeof dialog.showModal === "function") dialog.showModal();
    else showMessage(`${title.textContent} — ${price.textContent}`);
  }

  function setWishlistMode() {
    wishlistOnly = !wishlistOnly;
    activeCategory = "";
    if (searchInput) searchInput.value = "";
    if (wishlistButton) {
      wishlistButton.setAttribute("aria-pressed", String(wishlistOnly));
      wishlistButton.setAttribute(
        "aria-label",
        wishlistOnly ? "Show all products" : "Show wishlist"
      );
    }
    applyFilters(true);
  }

  function initializeInteractions() {
    if (typeof window.Swiper === "function") {
      document.querySelectorAll(".mySwiper").forEach((element) => {
        new window.Swiper(element, {
          slidesPerView: 2,
          spaceBetween: 10,
          pagination: {
            el: element.querySelector(".swiper-pagination"),
            clickable: true,
          },
          breakpoints: {
            640: { slidesPerView: 2, spaceBetween: 10 },
            768: { slidesPerView: 3, spaceBetween: 10 },
            1024: { slidesPerView: 4, spaceBetween: 10 },
          },
        });
      });
    }

    if (typeof window.ScrollReveal === "function") {
      window.ScrollReveal().reveal(".top_nav, .nav, .header", {
        origin: "bottom",
        distance: "20px",
        opacity: 0,
        duration: 700,
      });
      window.ScrollReveal().reveal(".section, .footer", {
        origin: "bottom",
        distance: "20px",
        opacity: 0,
        duration: 700,
        interval: 80,
      });
    }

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

    if (searchForm) {
      searchForm.addEventListener("submit", (event) => {
        event.preventDefault();
        activeCategory = "";
        wishlistOnly = false;
        if (wishlistButton) wishlistButton.setAttribute("aria-pressed", "false");
        applyFilters(true);
      });
    }
    if (searchInput) {
      searchInput.addEventListener("input", () => {
        activeCategory = "";
        wishlistOnly = false;
        if (wishlistButton) wishlistButton.setAttribute("aria-pressed", "false");
        applyFilters(false);
      });
    }
    wishlistButton?.addEventListener("click", setWishlistMode);
    document.querySelectorAll(".mobile_wishlist_toggle").forEach((button) => {
      button.addEventListener("click", () => {
        setWishlistMode();
        mobileNav?.classList.add("mobile_nav_hide");
        hamburger?.setAttribute("aria-expanded", "false");
      });
    });

    document.addEventListener("click", (event) => {
      const target = event.target;
      const addButton = target.closest(".add_to_cart");
      if (addButton) {
        addProductToCart(addButton);
        const dialog = addButton.closest("dialog");
        if (dialog && dialog.open) dialog.close();
        return;
      }

      const icon = target.closest(".card_top_icon");
      if (icon) {
        const card = icon.closest(".card");
        if (icon.classList.contains("wishlist_toggle")) toggleWishlist(card);
        else openProductPreview(card);
        return;
      }

      const categoryTile = target.closest(".category");
      if (categoryTile) {
        setCategory(categoryTile.querySelector(".category_name").textContent, true);
        return;
      }

      const signupLink = target.closest(".signup_link");
      if (signupLink) {
        event.preventDefault();
        showMessage("Account creation needs a connected authentication service.");
        return;
      }

      const headerCategory = target.closest(".header_filter_link");
      if (headerCategory) {
        event.preventDefault();
        setCategory(headerCategory.textContent, true);
        return;
      }

      if (
        target.closest(".container_btn_a, .gallery_item_link, .trending_btn, .top_nav_link")
      ) {
        event.preventDefault();
        activeCategory = "";
        wishlistOnly = false;
        if (searchInput) searchInput.value = "";
        if (wishlistButton) wishlistButton.setAttribute("aria-pressed", "false");
        applyFilters(true);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (
        (event.key === "Enter" || event.key === " ") &&
          event.target.matches(".card_top_icon, .category")
      ) {
        event.preventDefault();
        event.target.click();
      }
    });

    window.addEventListener("store:error", (event) => showMessage(event.detail));
    window.addEventListener("storage", () => {
      updateCartCount();
      syncWishlistIcons();
      applyFilters(false);
    });
    window.addEventListener("hashchange", () => {
      const shouldShowWishlist = window.location.hash === "#wishlist";
      if (wishlistOnly === shouldShowWishlist) return;
      wishlistOnly = shouldShowWishlist;
      activeCategory = "";
      if (searchInput) searchInput.value = "";
      if (wishlistButton) {
        wishlistButton.setAttribute("aria-pressed", String(wishlistOnly));
        wishlistButton.setAttribute(
          "aria-label",
          wishlistOnly ? "Show all products" : "Show wishlist"
        );
      }
      applyFilters(false);
    });
  }

  hydrateProducts();
  initializeInteractions();
  const searchParams = new URLSearchParams(window.location.search);
  if (searchInput && searchParams.has("search")) {
    searchInput.value = searchParams.get("search");
  }
  if (window.location.hash === "#wishlist") {
    wishlistOnly = true;
  }
  if (wishlistButton) {
    wishlistButton.setAttribute("aria-pressed", String(wishlistOnly));
    wishlistButton.setAttribute(
      "aria-label",
      wishlistOnly ? "Show all products" : "Show wishlist"
    );
  }
  applyFilters(false);
  if (window.location.hash === "#wishlist") {
    catalog?.scrollIntoView({ block: "start" });
  }
})();
