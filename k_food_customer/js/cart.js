// Cart functionality
let cart = {
  items: [],
  total: 0,
  itemsInCart: [],

  init: function () {
    this.updateCartDisplay();
    this.bindEvents();
    this.loadCartItems();
  },

  bindEvents: function () {
    // Add to cart button click - using event delegation
    document.body.addEventListener("click", (e) => {
      if (e.target.matches(".add-to-cart-btn")) {
        e.preventDefault();
        e.stopPropagation();
        const productId = e.target.dataset.productId;
        this.addToCart(productId);
      }
    });    // Cart icon click - show cart modal
    document.getElementById("cart-icon").addEventListener("click", () => {
      this.showCartModal();
    });

    // Event delegation for cart item controls
    document.getElementById('cart-items').addEventListener('click', (e) => {
      const button = e.target;
      if (!button.dataset.id) return;

      const itemId = button.dataset.id;
      const currentQuantity = parseInt(button.parentElement.querySelector('span').textContent);
      
      if (button.classList.contains('minus')) {
        if (currentQuantity > 1) {
          this.updateItemQuantity(itemId, currentQuantity - 1);
        } else if (confirm('Remove item from cart?')) {
          this.removeItem(itemId);
        }
      } else if (button.classList.contains('plus')) {
        this.updateItemQuantity(itemId, currentQuantity + 1);
      } else if (button.classList.contains('cart-remove-btn')) {
        this.removeItem(itemId);
      }
    });
  },

  addToCart: function (productId) {
    // Verify user is logged in
    if (!isLoggedIn()) {
      showNotification("Please log in to add items to cart", "error");
      setTimeout(() => {
        window.location.href = 'login.php';
      }, 2000);
      return;
    }

    // Send request to add item to cart
    fetch("cart_handler.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `action=add&product_id=${productId}`,
    })
    .then(response => response.json())
    .then(data => {
      if (data.success) {
        this.updateCartDisplay();
        this.showCartModal();
        showNotification("Item added to cart", "success");
      } else {
        showNotification(data.error || "Failed to add item to cart", "error");
      }
    })
    .catch(error => {
      console.error('Error:', error);
      showNotification("Error adding item to cart", "error");
    });
    // Prevent any potential event bubbling
    event && event.preventDefault();
    
    // Send add to cart request to server
    fetch("cart_handler.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `action=add&product_id=${productId}&quantity=1`,
    })
    .then((response) => response.json())
    .then((data) => {
      if (data.success) {
        this.loadCartItems(); // Refresh cart from server
        this.showCartModal();
        showNotification("Item added to cart");
      } else {
        showNotification(data.error || "Failed to add item", "error");
      }
    })
    .catch(error => {
      console.error('Error:', error);
      showNotification("Error adding item to cart", "error");
    });
  },

  updateQuantity: function (cartId, quantity) {
    fetch("cart_handler.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `action=update&cart_id=${cartId}&quantity=${quantity}`,
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          this.updateCartDisplay();
        }
      });
  },

  removeItem: function (cartId) {
    fetch("cart_handler.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `action=remove&cart_id=${cartId}`,
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          this.updateCartDisplay();
          showNotification("Item removed from cart");
        }
      });
  },

  loadCartItems: function () {
    if (!isLoggedIn()) return;

    fetch("cart_handler.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: "action=get",
    })
      .then((response) => response.json())
      .then((data) => {
        if (data.success) {
          this.items = data.items;
          this.total = data.cartTotal;
          this.updateCartDisplay();
        }
      });
  },

  updateCartDisplay: function () {
    const cartCount = document.getElementById("cart-count");
    const cartItems = document.getElementById("cart-items");
    const cartTotal = document.getElementById("cart-total");

    if (cartCount) {
      cartCount.textContent = this.itemsInCart.reduce((sum, item) => sum + item.quantity, 0);
    }

    if (cartItems) {
      cartItems.innerHTML = '';
      
      if (this.itemsInCart.length === 0) {
        cartItems.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
        return;
      }

      const itemsContainer = document.createElement('div');
      itemsContainer.className = 'cart-items-container';

      this.itemsInCart.forEach(item => {
        const itemElement = document.createElement('div');
        itemElement.className = 'cart-item';
        itemElement.innerHTML = `
          <img src="${item.image}" alt="${item.name}">
          <div class="cart-item-details">
            <span class="cart-item-name">${item.name}</span>
            <span class="cart-item-price">₱${item.price.toFixed(2)}</span>
          </div>
          <div class="cart-quantity">
            <button class="quantity-btn minus" data-id="${item.id}">-</button>
            <span>${item.quantity}</span>
            <button class="quantity-btn plus" data-id="${item.id}">+</button>
          </div>
          <button class="cart-remove-btn" data-id="${item.id}">×</button>
        `;

        itemsContainer.appendChild(itemElement);
      });

      cartItems.appendChild(itemsContainer);
    }

    if (cartTotal) {
      const total = this.itemsInCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      cartTotal.textContent = "₱" + total.toFixed(2);
    }
  },

  showCartModal: function () {
    const modal = document.getElementById("cart-modal");
    modal.style.display = "block";
    this.updateCartModal();
  },

  updateItemQuantity: function(itemId, change) {
    // Prevent event bubbling that might cause double execution
    event.stopPropagation();
    
    fetch("cart_handler.php", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: `action=update&cart_id=${itemId}&quantity=${change}`,
    })
    .then((response) => response.json())
    .then((data) => {
      if (data.success) {
        this.loadCartItems(); // Refresh cart from server
        showNotification("Quantity updated");
      } else {
        showNotification("Failed to update quantity", "error");
      }
    })
    .catch(error => {
      console.error('Error:', error);
      showNotification("Error updating quantity", "error");
    });
  },

  removeItem: function(itemId) {
    this.itemsInCart = this.itemsInCart.filter(item => item.id !== itemId);
    this.updateCartDisplay();
    this.saveCart();
    showNotification("Item removed from cart");
  },

  saveCart: function() {
    localStorage.setItem('cart', JSON.stringify(this.itemsInCart));
  },

  loadCart: function() {
    const savedCart = localStorage.getItem('cart');
    if (savedCart) {
      this.itemsInCart = JSON.parse(savedCart);
      this.updateCartDisplay();
    }
  },

  checkout: async function() {
    const loggedIn = await isLoggedIn();
    if (!loggedIn) {  
      window.location.href = 'login.php';
      return;
    }

    if (this.itemsInCart.length === 0) {
      showNotification("Your cart is empty", "error");
      return;
    }

    // Save current cart to localStorage before redirecting
    this.saveCart();
    
    // Redirect to checkout page
    window.location.href = 'checkout.php';
  }
};

// Initialize cart when document is ready
document.addEventListener("DOMContentLoaded", () => {
  cart.init();
  cart.loadCart();
  cart.bindEvents();
});

async function isLoggedIn() {
  try {
    const response = await fetch('api/check_session.php');
    const data = await response.json();
    return data.isLoggedIn;
  } catch (error) {
    console.error('Error checking login status:', error);
    return false;
  }
}

function showLoginPrompt() {
  window.location.href = 'login.php';
}

function showNotification(message, type = "success") {
  const notification = document.createElement("div");
  notification.className = `notification ${type}`;
  notification.textContent = message;
  document.body.appendChild(notification);

  setTimeout(() => {
    notification.remove();
  }, 3000);
}
