const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

const DATA_FILE = path.join(__dirname, 'data', 'shop.json');

// Создаём папку data если нет
if (!fs.existsSync(path.join(__dirname, 'data'))) {
    fs.mkdirSync(path.join(__dirname, 'data'));
}

// Товары по умолчанию
const defaultProducts = [
    { id: 1, name: "Легионер Хаоса", faction: "Хаос", price: 3500, image: "https://via.placeholder.com/300x300?text=Chaos+Marine", description: "Космический десантник Хаоса", inStock: true },
    { id: 2, name: "Ультрамарин", faction: "Космодесант", price: 3200, image: "https://via.placeholder.com/300x300?text=Ultramarine", description: "Верный слуга Императора", inStock: true },
    { id: 3, name: "Орк-Ноб", faction: "Орки", price: 2800, image: "https://via.placeholder.com/300x300?text=Ork+Nob", description: "Большой и зелёный", inStock: true },
    { id: 4, name: "Тиранид-Гаргант", faction: "Тираниды", price: 4200, image: "https://via.placeholder.com/300x300?text=Tyranid", description: "Чужой монстр", inStock: false },
    { id: 5, name: "Танк Леман Русс", faction: "Имперская Гвардия", price: 8900, image: "https://via.placeholder.com/300x300?text=Leman+Russ", description: "Основной боевой танк", inStock: true },
    { id: 6, name: "Некрон-Воин", faction: "Некроны", price: 3100, image: "https://via.placeholder.com/300x300?text=Necron", description: "Бессмертный воин", inStock: true },
    { id: 7, name: "Эльдар-Феникс", faction: "Эльдары", price: 3600, image: "https://via.placeholder.com/300x300?text=Eldar", description: "Изящный и смертоносный", inStock: true },
    { id: 8, name: "Командующий Кастодес", faction: "Адептус Кустодес", price: 5000, image: "https://via.placeholder.com/300x300?text=Custodes", description: "Золотой страж Терры", inStock: true }
];

// Создаём или обновляем базу данных
if (!fs.existsSync(DATA_FILE)) {
    const initialData = {
        products: defaultProducts,
        orders: [],
        nextOrderId: 1
    };
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2));
    console.log('✅ Создана новая база данных');
} else {
    // Проверяем существующий файл
    try {
        const existing = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
        if (!existing.products || existing.products.length === 0) {
            existing.products = defaultProducts;
            fs.writeFileSync(DATA_FILE, JSON.stringify(existing, null, 2));
            console.log('✅ Добавлены товары');
        }
        if (!existing.orders) existing.orders = [];
        if (!existing.nextOrderId) existing.nextOrderId = 1;
    } catch (e) {
        // Если файл повреждён, создаём новый
        const freshData = {
            products: defaultProducts,
            orders: [],
            nextOrderId: 1
        };
        fs.writeFileSync(DATA_FILE, JSON.stringify(freshData, null, 2));
        console.log('✅ Файл повреждён, создан новый');
    }
}

// Функции для работы с данными
function readData() {
    const data = fs.readFileSync(DATA_FILE, 'utf8');
    return JSON.parse(data);
}

function writeData(data) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// API РОУТЫ - проверяем что они есть
app.get('/api/products', (req, res) => {
    console.log('📦 Запрос товаров получен');
    try {
        const data = readData();
        res.json(data.products);
    } catch (error) {
        console.error('Ошибка:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/orders', (req, res) => {
    console.log('📋 Запрос заказов получен');
    try {
        const data = readData();
        res.json(data.orders);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка' });
    }
});

app.post('/api/order', (req, res) => {
    console.log('💾 Новый заказ');
    try {
        const data = readData();
        const { items, total, customerName, customerEmail } = req.body;
        
        const order = {
            id: data.nextOrderId++,
            date: new Date().toISOString(),
            items: items,
            total: total,
            customerName: customerName,
            customerEmail: customerEmail,
            status: 'pending'
        };
        
        data.orders.push(order);
        writeData(data);
        res.json({ success: true, orderId: order.id });
    } catch (error) {
        res.status(500).json({ error: 'Ошибка' });
    }
});

// Запуск сервера
app.listen(PORT, () => {
    console.log(`\n⚔️  WARHAMMER 40,000 SHOP`);
    console.log(`🚀 Запущен на http://localhost:${PORT}`);
    console.log(`📦 Товаров в базе: ${readData().products.length}`);
    console.log(`✅ API доступен: http://localhost:${PORT}/api/products\n`);
});