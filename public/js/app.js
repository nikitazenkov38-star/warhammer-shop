// Глобальное состояние
let products = [];
let cart = JSON.parse(localStorage.getItem('warhammerCart')) || [];
let currentFilter = 'all';
let currentSearch = '';

// DOM элементы
const productsGrid = document.getElementById('productsGrid');
const cartContent = document.getElementById('cartContent');
const ordersContent = document.getElementById('ordersContent');
const cartCount = document.getElementById('cartCount');
const factionFilter = document.getElementById('factionFilter');
const searchInput = document.getElementById('searchInput');
const cartIcon = document.getElementById('cartIcon');
const checkoutModal = document.getElementById('checkoutModal');
const modalClose = document.querySelector('.modal-close');
const checkoutForm = document.getElementById('checkoutForm');

// Загрузка товаров
async function loadProducts() {
    try {
        const response = await fetch('/api/products');
        products = await response.json();
        renderProducts();
    } catch (error) {
        console.error('Ошибка загрузки:', error);
        productsGrid.innerHTML = '<div class="loading">Ошибка загрузки товаров</div>';
    }
}

// Фильтрация товаров
function filterProducts() {
    return products.filter(product => {
        const matchFaction = currentFilter === 'all' || product.faction === currentFilter;
        const matchSearch = product.name.toLowerCase().includes(currentSearch.toLowerCase()) ||
                           product.faction.toLowerCase().includes(currentSearch.toLowerCase());
        return matchFaction && matchSearch;
    });
}

// Рендер товаров
function renderProducts() {
    const filtered = filterProducts();
    
    if (filtered.length === 0) {
        productsGrid.innerHTML = '<div class="loading">Ничего не найдено</div>';
        return;
    }
    
    productsGrid.innerHTML = filtered.map(product => `
        <div class="product-card">
            <img src="${product.image}" alt="${product.name}" class="product-image">
            <div class="product-info">
                <div class="product-name">${product.name}</div>
                <div class="product-faction">${product.faction}</div>
                <div class="product-price">${product.price.toLocaleString()} <span>₽</span></div>
                <div class="product-stock ${product.inStock ? 'in-stock' : 'out-of-stock'}">
                    ${product.inStock ? '✓ В наличии' : '✗ Нет в наличии'}
                </div>
                <button class="btn-add" onclick="addToCart(${product.id})" ${!product.inStock ? 'disabled' : ''}>
                    ${product.inStock ? '<i class="fas fa-cart-plus"></i> В корзину' : 'Нет в наличии'}
                </button>
            </div>
        </div>
    `).join('');
}

// Добавление в корзину
window.addToCart = function(productId) {
    const product = products.find(p => p.id === productId);
    if (!product || !product.inStock) return;
    
    const existingItem = cart.find(item => item.id === productId);
    if (existingItem) {
        existingItem.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: product.price,
            quantity: 1,
            image: product.image
        });
    }
    
    saveCart();
    updateCartCount();
    showNotification('Товар добавлен в корзину!');
};

// Сохранение корзины
function saveCart() {
    localStorage.setItem('warhammerCart', JSON.stringify(cart));
}

// Обновление счетчика корзины
function updateCartCount() {
    const count = cart.reduce((sum, item) => sum + item.quantity, 0);
    cartCount.textContent = count;
}

// Рендер корзины
function renderCart() {
    if (cart.length === 0) {
        cartContent.innerHTML = `
            <div class="empty-cart">
                <i class="fas fa-shopping-basket"></i>
                <p>Корзина пуста</p>
                <button class="btn-primary" onclick="document.querySelector('[data-tab=\'catalog\']').click()">
                    Перейти в каталог
                </button>
            </div>
        `;
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    cartContent.innerHTML = `
        ${cart.map(item => `
            <div class="cart-item">
                <div class="cart-item-info">
                    <div class="cart-item-name">${item.name}</div>
                    <div class="cart-item-price">${item.price.toLocaleString()} ₽</div>
                </div>
                <div class="cart-item-quantity">
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${item.quantity - 1})">-</button>
                    <span>${item.quantity}</span>
                    <button class="quantity-btn" onclick="updateQuantity(${item.id}, ${item.quantity + 1})">+</button>
                </div>
                <button class="cart-item-remove" onclick="removeFromCart(${item.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        `).join('')}
        <div class="cart-total">
            Итого: <span>${total.toLocaleString()} ₽</span>
        </div>
        <button class="btn-primary btn-large" onclick="openCheckout()">
            <i class="fas fa-check"></i> Оформить заказ
        </button>
    `;
}

// Обновление количества
window.updateQuantity = function(id, newQuantity) {
    if (newQuantity <= 0) {
        removeFromCart(id);
        return;
    }
    
    const item = cart.find(i => i.id === id);
    if (item) {
        item.quantity = newQuantity;
        saveCart();
        updateCartCount();
        renderCart();
    }
};

// Удаление из корзины
window.removeFromCart = function(id) {
    cart = cart.filter(item => item.id !== id);
    saveCart();
    updateCartCount();
    renderCart();
    if (document.querySelector('[data-tab="cart"]').classList.contains('active')) {
        renderCart();
    }
};

// Открытие оформления заказа
window.openCheckout = function() {
    if (cart.length === 0) {
        alert('Корзина пуста!');
        return;
    }
    
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    document.getElementById('orderSummary').innerHTML = `
        <p><strong>Товаров:</strong> ${cart.reduce((s, i) => s + i.quantity, 0)} шт.</p>
        <p><strong>Сумма:</strong> ${total.toLocaleString()} ₽</p>
        <hr>
        ${cart.map(item => `<p>${item.name} × ${item.quantity} = ${(item.price * item.quantity).toLocaleString()} ₽</p>`).join('')}
    `;
    checkoutModal.style.display = 'flex';
};

// Оформление заказа
checkoutForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const customerName = document.getElementById('customerName').value;
    const customerEmail = document.getElementById('customerEmail').value;
    const total = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    try {
        const response = await fetch('/api/order', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: cart,
                total: total,
                customerName: customerName,
                customerEmail: customerEmail
            })
        });
        
        const result = await response.json();
        
        if (result.success) {
            alert(`Заказ #${result.orderId} оформлен! Спасибо за покупку!`);
            cart = [];
            saveCart();
            updateCartCount();
            renderCart();
            checkoutModal.style.display = 'none';
            checkoutForm.reset();
            loadOrders();
        }
    } catch (error) {
        alert('Ошибка оформления заказа');
    }
});

// Загрузка заказов
async function loadOrders() {
    try {
        const response = await fetch('/api/orders');
        const orders = await response.json();
        
        if (orders.length === 0) {
            ordersContent.innerHTML = `
                <div class="empty-orders">
                    <i class="fas fa-receipt"></i>
                    <p>У вас пока нет заказов</p>
                </div>
            `;
            return;
        }
        
        ordersContent.innerHTML = orders.map(order => `
            <div class="cart-item">
                <div>
                    <strong>Заказ #${order.id}</strong><br>
                    Дата: ${new Date(order.date).toLocaleString()}<br>
                    Сумма: ${order.total.toLocaleString()} ₽<br>
                    Статус: ${order.status === 'pending' ? 'Ожидает обработки' : 'Выполнен'}
                </div>
                <div>
                    <small>${order.items.reduce((s, i) => s + i.quantity, 0)} товаров</small>
                </div>
            </div>
        `).join('');
    } catch (error) {
        ordersContent.innerHTML = '<div class="loading">Ошибка загрузки заказов</div>';
    }
}

// Уведомление
function showNotification(message) {
    const notification = document.createElement('div');
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #c5a028;
        color: #1a1a1a;
        padding: 12px 24px;
        border-radius: 8px;
        z-index: 2000;
        animation: fadeIn 0.3s;
    `;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 2000);
}

// Переключение вкладок
document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const tabId = btn.dataset.tab;
        
        document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
        document.getElementById(`${tabId}-tab`).classList.add('active');
        
        if (tabId === 'cart') {
            renderCart();
        } else if (tabId === 'orders') {
            loadOrders();
        }
    });
});

// Фильтры
factionFilter.addEventListener('change', (e) => {
    currentFilter = e.target.value;
    renderProducts();
});

searchInput.addEventListener('input', (e) => {
    currentSearch = e.target.value;
    renderProducts();
});

cartIcon.addEventListener('click', () => {
    document.querySelector('[data-tab="cart"]').click();
});

modalClose.addEventListener('click', () => {
    checkoutModal.style.display = 'none';
});

window.addEventListener('click', (e) => {
    if (e.target === checkoutModal) {
        checkoutModal.style.display = 'none';
    }
});

// Инициализация
updateCartCount();
loadProducts();