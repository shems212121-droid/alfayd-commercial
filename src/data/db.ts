// ============================================
// مجمع الفيض التجاري - Data Layer
// localStorage-based database with CRUD helpers
// ============================================

import type { CurrencyCode } from './currency'

export interface Category {
    category_id: string;
    name: string;
}

export interface Product {
    product_id: string;
    barcode: string;
    name: string;
    category_id: string;
    description: string;
    image_url: string;
    purchase_price: number;
    sale_price: number;
    currency: CurrencyCode;
    stock_quantity: number;
    min_stock_level: number;
    warranty_period: string;
    serial_numbers: string[];
}

export interface Supplier {
    supplier_id: string;
    supplier_name: string;
    phone: string;
    address: string;
}

export interface Purchase {
    purchase_id: string;
    supplier_id: string;
    purchase_date: string;
    total_amount: number;
    items: PurchaseItem[];
}

export interface PurchaseItem {
    item_id: string;
    purchase_id: string;
    product_id: string;
    quantity: number;
    unit_cost: number;
}

export interface Sale {
    sale_id: string;
    customer_name: string;
    sale_date: string;
    total_price: number;
    payment_method: 'نقدي' | 'آجل' | 'بطاقة';
    items: SaleItem[];
}

export interface SaleItem {
    item_id: string;
    sale_id: string;
    product_id: string;
    quantity: number;
    unit_price: number;
    discount: number;
}

// ---- Utility ----
function genId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function getStore<T>(key: string): T[] {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : [];
}

function setStore<T>(key: string, data: T[]): void {
    localStorage.setItem(key, JSON.stringify(data));
}

// ---- Categories ----
export const categoriesDB = {
    getAll: (): Category[] => getStore<Category>('categories'),
    getById: (id: string): Category | undefined => getStore<Category>('categories').find(c => c.category_id === id),
    add: (name: string): Category => {
        const cats = getStore<Category>('categories');
        const cat: Category = { category_id: genId(), name };
        cats.push(cat);
        setStore('categories', cats);
        return cat;
    },
    update: (id: string, name: string): void => {
        const cats = getStore<Category>('categories').map(c => c.category_id === id ? { ...c, name } : c);
        setStore('categories', cats);
    },
    delete: (id: string): void => {
        setStore('categories', getStore<Category>('categories').filter(c => c.category_id !== id));
    }
};

// ---- Products ----
export const productsDB = {
    getAll: (): Product[] => getStore<Product>('products'),
    getById: (id: string): Product | undefined => getStore<Product>('products').find(p => p.product_id === id),
    getByBarcode: (barcode: string): Product | undefined => getStore<Product>('products').find(p => p.barcode === barcode),
    add: (product: Omit<Product, 'product_id'>): Product => {
        const products = getStore<Product>('products');
        const p: Product = { ...product, product_id: genId() };
        products.push(p);
        setStore('products', products);
        return p;
    },
    update: (id: string, data: Partial<Product>): void => {
        const products = getStore<Product>('products').map(p => p.product_id === id ? { ...p, ...data } : p);
        setStore('products', products);
    },
    delete: (id: string): void => {
        setStore('products', getStore<Product>('products').filter(p => p.product_id !== id));
    },
    getLowStock: (): Product[] => getStore<Product>('products').filter(p => p.stock_quantity <= p.min_stock_level),
    updateStock: (id: string, change: number): void => {
        const products = getStore<Product>('products').map(p =>
            p.product_id === id ? { ...p, stock_quantity: Math.max(0, p.stock_quantity + change) } : p
        );
        setStore('products', products);
    }
};

// ---- Suppliers ----
export const suppliersDB = {
    getAll: (): Supplier[] => getStore<Supplier>('suppliers'),
    getById: (id: string): Supplier | undefined => getStore<Supplier>('suppliers').find(s => s.supplier_id === id),
    add: (data: Omit<Supplier, 'supplier_id'>): Supplier => {
        const suppliers = getStore<Supplier>('suppliers');
        const s: Supplier = { ...data, supplier_id: genId() };
        suppliers.push(s);
        setStore('suppliers', suppliers);
        return s;
    },
    update: (id: string, data: Partial<Supplier>): void => {
        const suppliers = getStore<Supplier>('suppliers').map(s => s.supplier_id === id ? { ...s, ...data } : s);
        setStore('suppliers', suppliers);
    },
    delete: (id: string): void => {
        setStore('suppliers', getStore<Supplier>('suppliers').filter(s => s.supplier_id !== id));
    }
};

// ---- Purchases ----
export const purchasesDB = {
    getAll: (): Purchase[] => getStore<Purchase>('purchases'),
    getById: (id: string): Purchase | undefined => getStore<Purchase>('purchases').find(p => p.purchase_id === id),
    add: (data: Omit<Purchase, 'purchase_id'>): Purchase => {
        const purchases = getStore<Purchase>('purchases');
        const purchase: Purchase = { ...data, purchase_id: genId() };
        purchases.push(purchase);
        setStore('purchases', purchases);
        // Update stock for each item
        data.items.forEach(item => {
            productsDB.updateStock(item.product_id, item.quantity);
        });
        return purchase;
    },
    delete: (id: string): void => {
        setStore('purchases', getStore<Purchase>('purchases').filter(p => p.purchase_id !== id));
    }
};

// ---- Sales ----
export const salesDB = {
    getAll: (): Sale[] => getStore<Sale>('sales'),
    getById: (id: string): Sale | undefined => getStore<Sale>('sales').find(s => s.sale_id === id),
    add: (data: Omit<Sale, 'sale_id'>): Sale => {
        const sales = getStore<Sale>('sales');
        const sale: Sale = { ...data, sale_id: genId() };
        sales.push(sale);
        setStore('sales', sales);
        // Deduct stock for each item
        data.items.forEach(item => {
            productsDB.updateStock(item.product_id, -item.quantity);
        });
        return sale;
    },
    getByDateRange: (start: string, end: string): Sale[] => {
        return getStore<Sale>('sales').filter(s => s.sale_date >= start && s.sale_date <= end);
    },
    getToday: (): Sale[] => {
        const today = new Date().toISOString().split('T')[0];
        return getStore<Sale>('sales').filter(s => s.sale_date.startsWith(today));
    },
    getThisMonth: (): Sale[] => {
        const now = new Date();
        const monthStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
        return getStore<Sale>('sales').filter(s => s.sale_date.startsWith(monthStr));
    },
    delete: (id: string): void => {
        setStore('sales', getStore<Sale>('sales').filter(s => s.sale_id !== id));
    }
};

// ---- Seed Data ----
export function seedDatabase(): void {
    if (localStorage.getItem('db_seeded')) return;

    const categories: Category[] = [
        { category_id: 'cat1', name: 'أجهزة منزلية' },
        { category_id: 'cat2', name: 'أثاث' },
        { category_id: 'cat3', name: 'إلكترونيات' },
        { category_id: 'cat4', name: 'مكيفات' },
        { category_id: 'cat5', name: 'أدوات مطبخ' },
    ];
    setStore('categories', categories);

    const products: Product[] = [
        {
            product_id: 'prod1', barcode: '6281000000001', name: 'ثلاجة سامسونج 18 قدم',
            category_id: 'cat1', description: 'ثلاجة سامسونج بابين 18 قدم - فضي - موفرة للطاقة - نظام تبريد مزدوج',
            image_url: '', purchase_price: 1200, sale_price: 1650, currency: 'USD',
            stock_quantity: 8, min_stock_level: 2, warranty_period: 'سنتان', serial_numbers: ['SN-SAM-001', 'SN-SAM-002']
        },
        {
            product_id: 'prod2', barcode: '6281000000002', name: 'غسالة LG 9 كيلو',
            category_id: 'cat1', description: 'غسالة أوتوماتيكية LG 9 كيلو - تحميل أمامي - فضي - تقنية البخار',
            image_url: '', purchase_price: 900, sale_price: 1350, currency: 'USD',
            stock_quantity: 5, min_stock_level: 2, warranty_period: 'سنتان', serial_numbers: ['SN-LG-001']
        },
        {
            product_id: 'prod3', barcode: '6281000000003', name: 'تلفزيون سوني 55 بوصة',
            category_id: 'cat3', description: 'تلفزيون سوني 55 بوصة 4K - سمارت TV - نظام أندرويد - HDR',
            image_url: '', purchase_price: 1500, sale_price: 2200, currency: 'USD',
            stock_quantity: 12, min_stock_level: 3, warranty_period: 'سنة', serial_numbers: []
        },
        {
            product_id: 'prod4', barcode: '6281000000004', name: 'طقم كنب 7 مقاعد',
            category_id: 'cat2', description: 'طقم كنب حرف L - 7 مقاعد - قماش فاخر - لون بيج',
            image_url: '', purchase_price: 2000, sale_price: 3200, currency: 'USD',
            stock_quantity: 3, min_stock_level: 1, warranty_period: 'سنة', serial_numbers: []
        },
        {
            product_id: 'prod5', barcode: '6281000000005', name: 'مكيف سبليت 1.5 طن',
            category_id: 'cat4', description: 'مكيف سبليت جري 1.5 طن - بارد فقط - موفر للطاقة - واي فاي',
            image_url: '', purchase_price: 800, sale_price: 1150, currency: 'USD',
            stock_quantity: 15, min_stock_level: 5, warranty_period: 'سنتان', serial_numbers: []
        },
        {
            product_id: 'prod6', barcode: '6281000000006', name: 'طاولة طعام 6 كراسي',
            category_id: 'cat2', description: 'طاولة طعام خشب زان طبيعي مع 6 كراسي - لون بني',
            image_url: '', purchase_price: 600, sale_price: 950, currency: 'USD',
            stock_quantity: 6, min_stock_level: 2, warranty_period: '6 أشهر', serial_numbers: []
        },
        {
            product_id: 'prod7', barcode: '6281000000007', name: 'فرن كهربائي 60 لتر',
            category_id: 'cat5', description: 'فرن كهربائي من هومر - 60 لتر - شواية - مروحة تهوية',
            image_url: '', purchase_price: 150, sale_price: 250, currency: 'USD',
            stock_quantity: 20, min_stock_level: 5, warranty_period: 'سنة', serial_numbers: []
        },
        {
            product_id: 'prod8', barcode: '6281000000008', name: 'سماعة بلوتوث JBL',
            category_id: 'cat3', description: 'سماعة JBL Charge 5 - مقاومة للماء - بلوتوث 5.1 - بطارية 20 ساعة',
            image_url: '', purchase_price: 120, sale_price: 200, currency: 'USD',
            stock_quantity: 1, min_stock_level: 5, warranty_period: 'سنة', serial_numbers: []
        },
    ];
    setStore('products', products);

    const suppliers: Supplier[] = [
        { supplier_id: 'sup1', supplier_name: 'شركة الإلكترونيات المتحدة', phone: '0501234567', address: 'بغداد - شارع الصناعة' },
        { supplier_id: 'sup2', supplier_name: 'مصنع الأثاث الفاخر', phone: '0507654321', address: 'بغداد - المنطقة الصناعية' },
        { supplier_id: 'sup3', supplier_name: 'مؤسسة التبريد العالمية', phone: '0509876543', address: 'بغداد - شارع التجارة' },
    ];
    setStore('suppliers', suppliers);

    // Seed some sales for today
    const today = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const twoDaysAgo = new Date(Date.now() - 172800000).toISOString();

    const sales: Sale[] = [
        {
            sale_id: 'sale1', customer_name: 'أحمد محمد', sale_date: today,
            total_price: 1650, payment_method: 'نقدي',
            items: [{ item_id: 'si1', sale_id: 'sale1', product_id: 'prod1', quantity: 1, unit_price: 1650, discount: 0 }]
        },
        {
            sale_id: 'sale2', customer_name: 'علي حسن', sale_date: today,
            total_price: 2200, payment_method: 'بطاقة',
            items: [{ item_id: 'si2', sale_id: 'sale2', product_id: 'prod3', quantity: 1, unit_price: 2200, discount: 0 }]
        },
        {
            sale_id: 'sale3', customer_name: 'فاطمة العلي', sale_date: yesterday,
            total_price: 1350, payment_method: 'نقدي',
            items: [{ item_id: 'si3', sale_id: 'sale3', product_id: 'prod2', quantity: 1, unit_price: 1350, discount: 0 }]
        },
        {
            sale_id: 'sale4', customer_name: 'محمد عبدالله', sale_date: twoDaysAgo,
            total_price: 3200, payment_method: 'آجل',
            items: [{ item_id: 'si4', sale_id: 'sale4', product_id: 'prod4', quantity: 1, unit_price: 3200, discount: 0 }]
        },
    ];
    setStore('sales', sales);

    const purchases: Purchase[] = [
        {
            purchase_id: 'pur1', supplier_id: 'sup1', purchase_date: twoDaysAgo, total_amount: 6000,
            items: [
                { item_id: 'pi1', purchase_id: 'pur1', product_id: 'prod1', quantity: 5, unit_cost: 1200 },
            ]
        },
    ];
    setStore('purchases', purchases);

    localStorage.setItem('db_seeded', 'true');
}
