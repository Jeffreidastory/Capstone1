// Initialize Notification System
const notifications = new NotificationSystem();

// Order Management Class
class OrderManager {
    constructor() {
        this.orders = new Map();
        this.currentFilter = 'all';
        this.lastUpdate = null;
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.startPolling();
        this.loadOrders();
    }

    setupEventListeners() {
        // Filter buttons
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.status);
            });
        });

        // Navigation links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', (e) => {
                if (e.target.dataset.view) {
                    e.preventDefault();
                    this.changeView(e.target.dataset.view);
                }
            });
        });
    }

    setFilter(status) {
        this.currentFilter = status;
        document.querySelectorAll('.filter-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.status === status);
        });
        this.renderOrders();
    }

    changeView(view) {
        document.querySelectorAll('.nav-link').forEach(link => {
            link.classList.toggle('active', link.dataset.view === view);
        });
        this.loadOrders(view);
    }

    startPolling() {
        // Poll for new orders every 30 seconds
        setInterval(() => this.checkNewOrders(), 30000);
    }

    async loadOrders() {
        try {
            const response = await fetch('api/get_orders.php');
            const data = await response.json();
            
            if (data.success) {
                this.orders.clear();
                data.orders.forEach(order => {
                    this.orders.set(order.order_id, order);
                });
                this.renderOrders();
                this.lastUpdate = new Date();
            }
        } catch (error) {
            console.error('Error loading orders:', error);
            notifications.error('Failed to load orders');
        }
    }

    async checkNewOrders() {
        try {
            const response = await fetch(`api/get_orders.php?since=${this.lastUpdate.toISOString()}`);
            const data = await response.json();
            
            if (data.success && data.orders.length > 0) {
                data.orders.forEach(order => {
                    if (!this.orders.has(order.order_id)) {
                        this.orders.set(order.order_id, order);
                        notifications.success('New order received!');
                    }
                });
                this.renderOrders();
            }
        } catch (error) {
            console.error('Error checking new orders:', error);
        }
    }

    renderOrders() {
        const container = document.getElementById('ordersContainer');
        let filteredOrders = Array.from(this.orders.values());

        // Apply filter
        if (this.currentFilter !== 'all') {
            filteredOrders = filteredOrders.filter(order => order.status === this.currentFilter);
        }

        // Sort orders by time (newest first)
        filteredOrders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

        if (filteredOrders.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <h3>No ${this.currentFilter} orders</h3>
                    <p>Orders will appear here</p>
                </div>
            `;
            return;
        }

        container.innerHTML = filteredOrders.map(order => this.createOrderCard(order)).join('');

        // Add event listeners to the new cards
        container.querySelectorAll('.order-card').forEach(card => {
            card.querySelector('.btn-primary').addEventListener('click', () => {
                this.updateOrderStatus(card.dataset.orderId);
            });
        });
    }

    createOrderCard(order) {
        const statusClasses = {
            pending: 'status-pending',
            preparing: 'status-preparing',
            ready: 'status-ready',
            delivered: 'status-delivered'
        };

        const nextActions = {
            pending: { text: 'Start Preparing', next: 'preparing' },
            preparing: { text: 'Mark Ready', next: 'ready' },
            ready: { text: 'Mark Delivered', next: 'delivered' },
            delivered: { text: 'Complete Order', next: 'completed' }
        };

        const timeSince = this.getTimeSince(new Date(order.created_at));

        return `
            <div class="order-card" data-order-id="${order.order_id}">
                <div class="order-header">
                    <span class="order-number">#${order.order_id}</span>
                    <span class="order-status ${statusClasses[order.status]}">${order.status}</span>
                </div>
                
                <div class="order-time">
                    <i class="far fa-clock"></i> ${timeSince}
                </div>
                
                <div class="order-items">
                    ${order.items.map(item => `
                        <div class="order-item">
                            <span class="item-name">${item.name}</span>
                            <span class="item-quantity">×${item.quantity}</span>
                        </div>
                    `).join('')}
                </div>
                
                <div class="order-total">
                    Total: ₱${order.total.toFixed(2)}
                </div>
                
                <div class="order-actions">
                    ${nextActions[order.status] ? `
                        <button class="btn btn-primary">
                            <i class="fas fa-arrow-right"></i>
                            ${nextActions[order.status].text}
                        </button>
                    ` : ''}
                    <button class="btn btn-outline" onclick="viewOrderDetails(${order.order_id})">
                        <i class="fas fa-eye"></i>
                        View Details
                    </button>
                </div>
            </div>
        `;
    }

    async updateOrderStatus(orderId) {
        const order = this.orders.get(parseInt(orderId));
        if (!order) return;

        const nextStatus = {
            pending: 'preparing',
            preparing: 'ready',
            ready: 'delivered',
            delivered: 'completed'
        }[order.status];

        if (!nextStatus) return;

        try {
            const response = await fetch('api/update_order_status.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    order_id: orderId,
                    status: nextStatus
                })
            });

            const data = await response.json();
            
            if (data.success) {
                order.status = nextStatus;
                this.orders.set(parseInt(orderId), order);
                this.renderOrders();
                notifications.success(`Order #${orderId} ${nextStatus}`);
            } else {
                notifications.error(data.message || 'Failed to update order status');
            }
        } catch (error) {
            console.error('Error updating order status:', error);
            notifications.error('Failed to update order status');
        }
    }

    getTimeSince(date) {
        const seconds = Math.floor((new Date() - date) / 1000);
        
        let interval = Math.floor(seconds / 86400);
        if (interval >= 1) return interval + ' day' + (interval > 1 ? 's' : '') + ' ago';
        
        interval = Math.floor(seconds / 3600);
        if (interval >= 1) return interval + ' hour' + (interval > 1 ? 's' : '') + ' ago';
        
        interval = Math.floor(seconds / 60);
        if (interval >= 1) return interval + ' minute' + (interval > 1 ? 's' : '') + ' ago';
        
        return 'Just now';
    }
}

// Initialize Order Manager
document.addEventListener('DOMContentLoaded', () => {
    window.orderManager = new OrderManager();
});

// Modal Functions
function viewOrderDetails(orderId) {
    const order = window.orderManager.orders.get(orderId);
    if (!order) return;

    const modal = document.getElementById('orderModal');
    modal.querySelector('.modal-content').innerHTML = `
        <div class="modal-header">
            <h2>Order #${order.order_id}</h2>
            <button class="modal-close" onclick="closeModal()">&times;</button>
        </div>
        <div class="modal-body">
            <div class="customer-info">
                <h3>Customer Information</h3>
                <p><strong>Name:</strong> ${order.customer_name}</p>
                <p><strong>Phone:</strong> ${order.customer_phone}</p>
                <p><strong>Address:</strong> ${order.delivery_address}</p>
            </div>
            <div class="order-details">
                <h3>Order Items</h3>
                ${order.items.map(item => `
                    <div class="detail-item">
                        <span>${item.name}</span>
                        <span>×${item.quantity}</span>
                        <span>₱${(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                `).join('')}
                <div class="order-total">
                    <strong>Total:</strong> ₱${order.total.toFixed(2)}
                </div>
            </div>
            <div class="order-notes">
                <h3>Special Instructions</h3>
                <p>${order.special_instructions || 'None'}</p>
            </div>
        </div>
    `;
    modal.style.display = 'block';
}

function closeModal() {
    document.getElementById('orderModal').style.display = 'none';
}