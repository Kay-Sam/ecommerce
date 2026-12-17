(function () {
  const CART_KEY = "exclusive.cart";
  const WISHLIST_KEY = "exclusive.wishlist";

  function reportStorageError(message, error) {
    console.error(message, error);
    window.dispatchEvent(
      new CustomEvent("store:error", {
        detail: "Your saved store data could not be read. You can continue shopping, but changes may not be saved.",
      })
    );
  }

  function readArray(key) {
    try {
      const storedValue = localStorage.getItem(key);
      if (!storedValue) return [];
      const value = JSON.parse(storedValue);
      if (!Array.isArray(value)) throw new TypeError("Expected an array.");
      return value;
    } catch (error) {
      reportStorageError("Unable to read storefront data from local storage.", error);
      return [];
    }
  }

  function getCart() {
    function sanitizeCart(items) {
      return items
        .filter(
          (item) =>
            item &&
            (typeof item.id === "string" || typeof item.id === "number") &&
            typeof item.title === "string" &&
            typeof item.image === "string" &&
            Number.isFinite(Number(item.price)) &&
            Number(item.price) > 0
        )
        .map((item) => ({
          id: /^\d+$/.test(String(item.id))
            ? `item-${item.id}`
            : String(item.id),
          title: item.title,
          image: item.image,
          price: Number(item.price),
          quantity: Math.max(1, Math.floor(Number(item.quantity) || 1)),
        }));
    }

    let currentValue;
    try {
      currentValue = localStorage.getItem(CART_KEY);
    } catch (error) {
      reportStorageError("Unable to read storefront data from local storage.", error);
      return [];
    }
    if (currentValue !== null) return sanitizeCart(readArray(CART_KEY));

    const legacyCart = sanitizeCart(readArray("cart"));
    if (legacyCart.length === 0) return [];

    const mergedItems = new Map();
    legacyCart.forEach((item) => {
      const existing = mergedItems.get(item.id);
      if (existing) existing.quantity += item.quantity;
      else mergedItems.set(item.id, item);
    });
    const migratedCart = Array.from(mergedItems.values());
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(migratedCart));
      localStorage.removeItem("cart");
    } catch (error) {
      reportStorageError("Unable to migrate your saved cart.", error);
    }
    return migratedCart;
  }

  function saveCart(cart) {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }

  function getWishlist() {
    return readArray(WISHLIST_KEY).filter(
      (id) => typeof id === "string" && id.length > 0
    );
  }

  function saveWishlist(wishlist) {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }

  window.Storefront = Object.freeze({
    getCart,
    saveCart,
    getWishlist,
    saveWishlist,
    formatMoney(amount) {
      return new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 2,
      }).format(amount);
    },
  });
})();
