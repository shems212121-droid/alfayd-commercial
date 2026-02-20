import { useState, useEffect } from 'react'
import { salesDB, productsDB, categoriesDB, type Sale, type Product } from '../data/db'
import { getExchangeRate } from '../data/currency'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts'

export default function Dashboard() {
    const [sales, setSales] = useState<Sale[]>([])
    const [products, setProducts] = useState<Product[]>([])

    useEffect(() => {
        setSales(salesDB.getAll())
        setProducts(productsDB.getAll())
    }, [])

    const todaySales = salesDB.getToday()
    const monthSales = salesDB.getThisMonth()
    const lowStock = productsDB.getLowStock()

    const todayTotal = todaySales.reduce((sum, s) => sum + s.total_price, 0)
    const monthTotal = monthSales.reduce((sum, s) => sum + s.total_price, 0)
    const totalProducts = products.length
    const totalInventoryValue = products.reduce((sum, p) => sum + (p.sale_price * p.stock_quantity), 0)
    const rate = getExchangeRate()
    const toUSD = (iqd: number) => (iqd / rate).toFixed(2)

    // Top selling products
    const productSalesMap: Record<string, { name: string; qty: number; revenue: number }> = {}
    sales.forEach(sale => {
        sale.items.forEach(item => {
            const product = productsDB.getById(item.product_id)
            if (product) {
                if (!productSalesMap[item.product_id]) {
                    productSalesMap[item.product_id] = { name: product.name, qty: 0, revenue: 0 }
                }
                productSalesMap[item.product_id].qty += item.quantity
                productSalesMap[item.product_id].revenue += item.unit_price * item.quantity
            }
        })
    })
    const topProducts = Object.values(productSalesMap).sort((a, b) => b.revenue - a.revenue).slice(0, 5)

    // Category distribution
    const categories = categoriesDB.getAll()
    const categoryData = categories.map(cat => ({
        name: cat.name,
        value: products.filter(p => p.category_id === cat.category_id).length
    })).filter(c => c.value > 0)

    const COLORS = ['#1a237e', '#1565c0', '#00c853', '#ff9800', '#ef5350', '#9c27b0']

    // Sales by day (last 7 days)
    const last7Days = Array.from({ length: 7 }, (_, i) => {
        const d = new Date()
        d.setDate(d.getDate() - (6 - i))
        return d.toISOString().split('T')[0]
    })
    const dailySalesData = last7Days.map(date => {
        const daySales = sales.filter(s => s.sale_date.startsWith(date))
        const dayName = new Date(date).toLocaleDateString('ar-IQ', { weekday: 'short' })
        return {
            name: dayName,
            المبيعات: daySales.reduce((sum, s) => sum + s.total_price, 0)
        }
    })

    // Profit calculation
    const totalCost = sales.reduce((sum, sale) => {
        return sum + sale.items.reduce((itemSum, item) => {
            const product = productsDB.getById(item.product_id)
            return itemSum + (product ? product.purchase_price * item.quantity : 0)
        }, 0)
    }, 0)
    const totalRevenue = sales.reduce((sum, s) => sum + s.total_price, 0)
    const totalProfit = totalRevenue - totalCost

    return (
        <div>
            {/* Stats Cards */}
            <div className="stats-grid">
                <div className="stat-card blue">
                    <div className="stat-icon blue">💰</div>
                    <div className="stat-info">
                        <h3>{todayTotal.toLocaleString()} <small style={{ fontSize: '0.5em', fontWeight: 400 }}>د.ع</small></h3>
                        <p style={{ fontSize: '0.7rem', color: '#4caf50', fontWeight: 700, margin: '2px 0 0' }}>≈ ${toUSD(todayTotal)}</p>
                        <p>مبيعات اليوم</p>
                    </div>
                </div>
                <div className="stat-card green">
                    <div className="stat-icon green">📅</div>
                    <div className="stat-info">
                        <h3>{monthTotal.toLocaleString()} <small style={{ fontSize: '0.5em', fontWeight: 400 }}>د.ع</small></h3>
                        <p style={{ fontSize: '0.7rem', color: '#4caf50', fontWeight: 700, margin: '2px 0 0' }}>≈ ${toUSD(monthTotal)}</p>
                        <p>مبيعات الشهر</p>
                    </div>
                </div>
                <div className="stat-card orange">
                    <div className="stat-icon orange">📦</div>
                    <div className="stat-info">
                        <h3>{totalProducts}</h3>
                        <p>إجمالي المنتجات</p>
                    </div>
                </div>
                <div className="stat-card red">
                    <div className="stat-icon red">⚠️</div>
                    <div className="stat-info">
                        <h3>{lowStock.length}</h3>
                        <p>تنبيهات نقص المخزون</p>
                    </div>
                </div>
            </div>

            {/* Charts */}
            <div className="charts-grid">
                {/* Sales Trend */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">📈 مبيعات آخر 7 أيام</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <LineChart data={dailySalesData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                            <XAxis dataKey="name" tick={{ fontFamily: 'Cairo', fontSize: 12 }} />
                            <YAxis tick={{ fontFamily: 'Cairo', fontSize: 12 }} />
                            <Tooltip
                                contentStyle={{ fontFamily: 'Cairo', borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                formatter={(value: number) => [value.toLocaleString() + ' دينار', 'المبيعات']}
                            />
                            <Line type="monotone" dataKey="المبيعات" stroke="#1a237e" strokeWidth={3} dot={{ fill: '#1a237e', r: 5 }} activeDot={{ r: 7 }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>

                {/* Top Products */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">🏆 الأكثر مبيعاً</h3>
                    </div>
                    {topProducts.length > 0 ? (
                        <ResponsiveContainer width="100%" height={280}>
                            <BarChart data={topProducts} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis type="number" tick={{ fontFamily: 'Cairo', fontSize: 11 }} />
                                <YAxis dataKey="name" type="category" width={120} tick={{ fontFamily: 'Cairo', fontSize: 11 }} />
                                <Tooltip
                                    contentStyle={{ fontFamily: 'Cairo', borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                    formatter={(value: number) => [value.toLocaleString() + ' دينار', 'الإيرادات']}
                                />
                                <Bar dataKey="revenue" fill="#1565c0" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    ) : (
                        <div className="empty-state">
                            <p>لا توجد مبيعات بعد</p>
                        </div>
                    )}
                </div>

                {/* Category Distribution */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">📁 توزيع الفئات</h3>
                    </div>
                    <ResponsiveContainer width="100%" height={280}>
                        <PieChart>
                            <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value"
                                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                            >
                                {categoryData.map((_, i) => (
                                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                                ))}
                            </Pie>
                            <Tooltip contentStyle={{ fontFamily: 'Cairo', borderRadius: 8 }} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>

                {/* Profit Summary */}
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">💹 ملخص الأرباح</h3>
                    </div>
                    <div style={{ padding: '20px 0' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, padding: '14px 16px', background: '#e3f2fd', borderRadius: 8 }}>
                            <span style={{ fontWeight: 600, color: '#1565c0' }}>إجمالي الإيرادات</span>
                            <div style={{ textAlign: 'left' }}>
                                <div style={{ fontWeight: 800, color: '#1565c0' }}>{totalRevenue.toLocaleString()} د.ع</div>
                                <div style={{ fontSize: '0.75rem', color: '#4caf50', fontWeight: 600 }}>≈ ${toUSD(totalRevenue)}</div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16, padding: '14px 16px', background: '#fff3e0', borderRadius: 8 }}>
                            <span style={{ fontWeight: 600, color: '#e65100' }}>إجمالي التكلفة</span>
                            <div style={{ textAlign: 'left' }}>
                                <div style={{ fontWeight: 800, color: '#e65100' }}>{totalCost.toLocaleString()} د.ع</div>
                                <div style={{ fontSize: '0.75rem', color: '#f57c00', fontWeight: 600 }}>≈ ${toUSD(totalCost)}</div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 16px', background: '#e8f5e9', borderRadius: 8 }}>
                            <span style={{ fontWeight: 600, color: '#2e7d32' }}>صافي الربح</span>
                            <div style={{ textAlign: 'left' }}>
                                <div style={{ fontWeight: 800, color: '#2e7d32', fontSize: '1.2rem' }}>{totalProfit.toLocaleString()} د.ع</div>
                                <div style={{ fontSize: '0.8rem', color: '#4caf50', fontWeight: 700 }}>≈ ${toUSD(totalProfit)}</div>
                            </div>
                        </div>
                        <div style={{ marginTop: 12, textAlign: 'center', fontSize: '0.7rem', color: '#94a3b8' }}>
                            💱 سعر الصرف: $1 = {rate.toLocaleString()} د.ع
                        </div>
                    </div>
                </div>
            </div>

            {/* Low Stock Alerts */}
            {lowStock.length > 0 && (
                <div className="card">
                    <div className="card-header">
                        <h3 className="card-title">🔴 تنبيهات نقص المخزون</h3>
                        <span className="badge-status danger">{lowStock.length} منتج</span>
                    </div>
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>المنتج</th>
                                    <th>الفئة</th>
                                    <th>المتوفر</th>
                                    <th>الحد الأدنى</th>
                                    <th>الحالة</th>
                                </tr>
                            </thead>
                            <tbody>
                                {lowStock.map(p => {
                                    const cat = categoriesDB.getById(p.category_id)
                                    return (
                                        <tr key={p.product_id}>
                                            <td style={{ fontWeight: 600 }}>{p.name}</td>
                                            <td>{cat?.name || '-'}</td>
                                            <td><strong>{p.stock_quantity}</strong></td>
                                            <td>{p.min_stock_level}</td>
                                            <td>
                                                <span className={`badge-status ${p.stock_quantity === 0 ? 'danger' : 'warning'}`}>
                                                    {p.stock_quantity === 0 ? 'نفذ' : 'منخفض'}
                                                </span>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    )
}
