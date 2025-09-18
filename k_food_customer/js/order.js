document.addEventListener("DOMContentLoaded", function () {
  // Get modal elements
  const modal = document.getElementById("orderModal");
  const closeBtn = document.getElementsByClassName("close")[0];
  const orderForm = document.getElementById("orderForm");
  const submitBtn = document.getElementById("place-order-submit");

  // Product mappings
  const productPrices = {
    1: 170.0, // Pastil
    2: 250.0, // Sushi
    3: 300.0, // Lasagna
  };

  const productNames = {
    1: "Pastil",
    2: "Sushi",
    3: "Lasagna",
  };

  // Function to check login status
  async function checkLoginStatus() {
    try {
      const response = await fetch('api/check_session.php');
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error checking login status:', error);
      return { isLoggedIn: false };
    }
  }

  // Handle order button clicks
  document.querySelectorAll('.order-btn').forEach(button => {
    button.addEventListener('click', async () => {
      // Check login status first
      const loginStatus = await checkLoginStatus();
      
      if (!loginStatus.isLoggedIn) {
        window.location.href = 'login.php';
        return;
      }
      
      const productId = button.getAttribute('data-product-id');
      const productName = productNames[productId] || button.parentElement.querySelector('h4').textContent;
      const price = productPrices[productId];

      // Set minimum date to tomorrow
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      document.getElementById("deliveryDate").min = tomorrow.toISOString().split('T')[0];
      
      // Set form values
      document.getElementById("product").value = productName;
      document.getElementById("totalPrice").value = `₱${price.toFixed(2)}`;
      
      // Store product ID and price in the form
      orderForm.setAttribute('data-product-id', productId);
      orderForm.setAttribute('data-price', price);
      
      // Show the modal
      modal.style.display = "block";
    });
  });

  // Close button functionality
  closeBtn.onclick = function() {
    modal.style.display = "none";
  };

  // Close when clicking outside the modal
  window.onclick = function(event) {
    if (event.target == modal) {
      modal.style.display = "none";
    }
  };

  // Handle quantity changes
  document.getElementById("quantity").addEventListener("change", function() {
    const price = parseFloat(orderForm.getAttribute('data-price'));
    const quantity = parseInt(this.value);
    const totalPrice = price * quantity;
    document.getElementById("totalPrice").value = `₱${totalPrice.toFixed(2)}`;
  });

  // Form submission handler
  orderForm.addEventListener("submit", async function(e) {
    e.preventDefault();
    
    // Check login status again before submitting
    const loginStatus = await checkLoginStatus();
    
    if (!loginStatus.isLoggedIn) {
      window.location.href = 'login.php';
      return;
    }

    // Get form data
    const orderDetails = {
      product: document.getElementById("product").value,
      quantity: parseInt(document.getElementById("quantity").value),
      totalPrice: document.getElementById("totalPrice").value,
      deliveryDate: document.getElementById("deliveryDate").value,
      productId: orderForm.getAttribute('data-product-id'),
      orderType: "direct"
    };

    // Store order details in sessionStorage for checkout
    sessionStorage.setItem('orderDetails', JSON.stringify(orderDetails));

    // Redirect to checkout page
    window.location.href = 'checkout.php';
  });
});
