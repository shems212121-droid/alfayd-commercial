import { useState, useEffect } from 'react'
import { salesDB, productsDB, categoriesDB, type Sale, type Product } from '../data/db'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import jsPDF from 'jspdf'

type ReportPeriod = 'daily' | 'monthly' | 'yearly'

export default function Reports() {
    const [sales, setSales] = useState<Sale[]>([])
    const [products, setProducts] = useState<Product[]>([])
    const [period, setPeriod] = useState<ReportPeriod>('daily')
    const [activeTab, setActiveTab] = useState<'sales' | 'inventory'>('sales')

    useEffect(() => {
        setSales(salesDB.getAll())
        setProducts(productsDB.getAll())
    }, [])

    // Sales by period
    const getSalesByPeriod = () => {
        const grouped: Record<string, { date: string; total: number; count: number; profit: number }> = {}

        sales.forEach(sale => {
            let key = ''
            const d = new Date(sale.sale_date)
            if (period === 'daily') key = d.toISOString().split('T')[0]
            else if (period === 'monthly') key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
            else key = `${d.getFullYear()}`

            if (!grouped[key]) grouped[key] = { date: key, total: 0, count: 0, profit: 0 }
            grouped[key].total += sale.total_price
            grouped[key].count += 1

            // Calculate profit
            sale.items.forEach(item => {
                const product = productsDB.getById(item.product_id)
                if (product) {
                    grouped[key].profit += (item.unit_price - product.purchase_price) * item.quantity
                }
            })
        })

        return Object.values(grouped).sort((a, b) => a.date.localeCompare(b.date))
    }

    const periodData = getSalesByPeriod()

    // Top products
    const productStats: Record<string, { name: string; qty: number; revenue: number; profit: number }> = {}
    sales.forEach(sale => {
        sale.items.forEach(item => {
            const product = productsDB.getById(item.product_id)
            if (product) {
                if (!productStats[item.product_id]) {
                    productStats[item.product_id] = { name: product.name, qty: 0, revenue: 0, profit: 0 }
                }
                productStats[item.product_id].qty += item.quantity
                productStats[item.product_id].revenue += item.unit_price * item.quantity
                productStats[item.product_id].profit += (item.unit_price - product.purchase_price) * item.quantity
            }
        })
    })
    const topProducts = Object.values(productStats).sort((a, b) => b.revenue - a.revenue)

    // Inventory valuation
    const totalMarketValue = products.reduce((sum, p) => sum + p.sale_price * p.stock_quantity, 0)
    const totalCostValue = products.reduce((sum, p) => sum + p.purchase_price * p.stock_quantity, 0)
    const potentialProfit = totalMarketValue - totalCostValue

    // Total sales stats
    const totalRevenue = sales.reduce((sum, s) => sum + s.total_price, 0)
    const totalSalesCount = sales.length
    const totalProfit = Object.values(productStats).reduce((sum, p) => sum + p.profit, 0)

    const exportPDF = () => {
        const doc = new jsPDF()
        doc.setFontSize(16)
        doc.text('Al-Fayd Commercial Complex - Sales Report', 105, 15, { align: 'center' })
        doc.setFontSize(10)
        doc.text(`Generated: ${new Date().toLocaleDateString('en-US')}`, 105, 23, { align: 'center' })

        let y = 35
        doc.setFontSize(12)
        doc.text('Sales Summary', 20, y)
        y += 10
        doc.setFontSize(10)
        doc.text(`Total Revenue: ${totalRevenue.toLocaleString()} IQD`, 20, y); y += 7
        doc.text(`Total Transactions: ${totalSalesCount}`, 20, y); y += 7
        doc.text(`Total Profit: ${totalProfit.toLocaleString()} IQD`, 20, y); y += 15

        doc.setFontSize(12)
        doc.text('Top Selling Products', 20, y); y += 10
        doc.setFontSize(9)

        // Header
        doc.setFillColor(26, 35, 126)
        doc.rect(15, y - 4, 180, 8, 'F')
        doc.setTextColor(255, 255, 255)
        doc.text('Product', 140, y)
        doc.text('Qty', 100, y)
        doc.text('Revenue', 60, y)
        doc.text('Profit', 25, y)
        doc.setTextColor(0, 0, 0)
        y += 10

        topProducts.slice(0, 10).forEach(p => {
            doc.text(p.name.substring(0, 30), 140, y)
            doc.text(`${p.qty}`, 100, y)
            doc.text(`${p.revenue.toLocaleString()}`, 60, y)
            doc.text(`${p.profit.toLocaleString()}`, 25, y)
            y += 7
        })

        doc.save(`sales_report_${Date.now()}.pdf`)
    }

    const exportCSV = () => {
        let csv = 'Product,Quantity,Revenue,Profit\n'
        topProducts.forEach(p => {
            csv += `"${p.name}",${p.qty},${p.revenue},${p.profit}\n`
        })
        const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `sales_report_${Date.now()}.csv`
        a.click()
        URL.revokeObjectURL(url)
    }

    return (
        <div>
            {/* Report Type Tabs */}
            <div className="filter-tabs" style={{ marginBottom: 24 }}>
                <button className={`filter-tab ${activeTab === 'sales' ? 'active' : ''}`} onClick={() => setActiveTab('sales')}>
                    📈 تقارير المبيعات
                </button>
                <button className={`filter-tab ${activeTab === 'inventory' ? 'active' : ''}`} onClick={() => setActiveTab('inventory')}>
                    📦 تقرير المخزون
                </button>
            </div>

            {activeTab === 'sales' && (
                <>
                    {/* Summary Stats */}
                    <div className="stats-grid">
                        <div className="stat-card blue">
                            <div className="stat-icon blue">💰</div>
                            <div className="stat-info">
                                <h3>{totalRevenue.toLocaleString()}</h3>
                                <p>إجمالي الإيرادات (دينار)</p>
                            </div>
                        </div>
                        <div className="stat-card green">
                            <div className="stat-icon green">📈</div>
                            <div className="stat-info">
                                <h3>{totalProfit.toLocaleString()}</h3>
                                <p>صافي الأرباح (دينار)</p>
                            </div>
                        </div>
                        <div className="stat-card orange">
                            <div className="stat-icon orange">🧾</div>
                            <div className="stat-info">
                                <h3>{totalSalesCount}</h3>
                                <p>عدد الفواتير</p>
                            </div>
                        </div>
                        <div className="stat-card red">
                            <div className="stat-icon red">📊</div>
                            <div className="stat-info">
                                <h3>{totalSalesCount > 0 ? Math.round(totalRevenue / totalSalesCount).toLocaleString() : 0}</h3>
                                <p>متوسط قيمة الفاتورة</p>
                            </div>
                        </div>
                    </div>

                    {/* Period Filter + Export */}
                    <div className="toolbar">
                        <div className="filter-tabs" style={{ marginBottom: 0 }}>
                            <button className={`filter-tab ${period === 'daily' ? 'active' : ''}`} onClick={() => setPeriod('daily')}>يومي</button>
                            <button className={`filter-tab ${period === 'monthly' ? 'active' : ''}`} onClick={() => setPeriod('monthly')}>شهري</button>
                            <button className={`filter-tab ${period === 'yearly' ? 'active' : ''}`} onClick={() => setPeriod('yearly')}>سنوي</button>
                        </div>
                        <div className="spacer" />
                        <button className="btn btn-outline btn-sm" onClick={exportCSV}>📥 تصدير Excel</button>
                        <button className="btn btn-primary btn-sm" onClick={exportPDF}>📄 تصدير PDF</button>
                    </div>

                    {/* Sales Chart */}
                    <div className="charts-grid">
                        <div className="card">
                            <div className="card-header">
                                <h3 className="card-title">📊 المبيعات حسب الفترة</h3>
                            </div>
                            {periodData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={periodData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="date" tick={{ fontFamily: 'Cairo', fontSize: 11 }} />
                                        <YAxis tick={{ fontFamily: 'Cairo', fontSize: 11 }} />
                                        <Tooltip contentStyle={{ fontFamily: 'Cairo', borderRadius: 8, border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                                            formatter={(value: number) => [value.toLocaleString() + ' دينار']} />
                                        <Bar dataKey="total" name="المبيعات" fill="#1a237e" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="profit" name="الأرباح" fill="#00c853" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="empty-state"><p>لا توجد بيانات</p></div>
                            )}
                        </div>

                        <div className="card">
                            <div className="card-header">
                                <h3 className="card-title">📈 اتجاه المبيعات</h3>
                            </div>
                            {periodData.length > 0 ? (
                                <ResponsiveContainer width="100%" height={300}>
                                    <LineChart data={periodData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="date" tick={{ fontFamily: 'Cairo', fontSize: 11 }} />
                                        <YAxis tick={{ fontFamily: 'Cairo', fontSize: 11 }} />
                                        <Tooltip contentStyle={{ fontFamily: 'Cairo', borderRadius: 8, border: 'none' }}
                                            formatter={(value: number) => [value.toLocaleString() + ' دينار']} />
                                        <Line type="monotone" dataKey="total" name="المبيعات" stroke="#1a237e" strokeWidth={3} dot={{ fill: '#1a237e', r: 4 }} />
                                        <Line type="monotone" dataKey="profit" name="الأرباح" stroke="#00c853" strokeWidth={2} dot={{ fill: '#00c853', r: 4 }} />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="empty-state"><p>لا توجد بيانات</p></div>
                            )}
                        </div>
                    </div>

                    {/* Top Products Table */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">🏆 تفاصيل المبيعات حسب المنتج</h3>
                        </div>
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>المنتج</th>
                                        <th>الكمية المباعة</th>
                                        <th>الإيرادات</th>
                                        <th>الأرباح</th>
                                        <th>هامش الربح</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {topProducts.map((p, i) => (
                                        <tr key={i}>
                                            <td style={{ fontWeight: 700, color: i < 3 ? 'var(--warning)' : 'var(--text-light)' }}>
                                                {i < 3 ? '🏅' : ''} {i + 1}
                                            </td>
                                            <td style={{ fontWeight: 600 }}>{p.name}</td>
                                            <td>{p.qty}</td>
                                            <td style={{ fontWeight: 600 }}>{p.revenue.toLocaleString()} د.ع</td>
                                            <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{p.profit.toLocaleString()} د.ع</td>
                                            <td>
                                                <span className="badge-status success">
                                                    {p.revenue > 0 ? ((p.profit / p.revenue) * 100).toFixed(1) : 0}%
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                            {topProducts.length === 0 && (
                                <div className="empty-state">
                                    <div className="empty-icon">📊</div>
                                    <h3>لا توجد مبيعات بعد</h3>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Sales Transactions */}
                    <div className="card" style={{ marginTop: 24 }}>
                        <div className="card-header">
                            <h3 className="card-title">🧾 سجل الفواتير</h3>
                        </div>
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>رقم الفاتورة</th>
                                        <th>الزبون</th>
                                        <th>التاريخ</th>
                                        <th>طريقة الدفع</th>
                                        <th>المبلغ</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {sales.sort((a, b) => new Date(b.sale_date).getTime() - new Date(a.sale_date).getTime()).map(s => (
                                        <tr key={s.sale_id}>
                                            <td><code style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: 4, fontSize: '0.8rem' }}>{s.sale_id.substring(0, 8)}</code></td>
                                            <td style={{ fontWeight: 600 }}>{s.customer_name}</td>
                                            <td>{new Date(s.sale_date).toLocaleDateString('ar-IQ')} {new Date(s.sale_date).toLocaleTimeString('ar-IQ', { hour: '2-digit', minute: '2-digit' })}</td>
                                            <td>
                                                <span className={`badge-status ${s.payment_method === 'نقدي' ? 'success' : s.payment_method === 'بطاقة' ? 'info' : 'warning'}`}>
                                                    {s.payment_method}
                                                </span>
                                            </td>
                                            <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{s.total_price.toLocaleString()} د.ع</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}

            {activeTab === 'inventory' && (
                <>
                    {/* Inventory Valuation Stats */}
                    <div className="stats-grid">
                        <div className="stat-card blue">
                            <div className="stat-icon blue">💎</div>
                            <div className="stat-info">
                                <h3>{totalMarketValue.toLocaleString()}</h3>
                                <p>قيمة المخزون (سعر السوق)</p>
                            </div>
                        </div>
                        <div className="stat-card orange">
                            <div className="stat-icon orange">💵</div>
                            <div className="stat-info">
                                <h3>{totalCostValue.toLocaleString()}</h3>
                                <p>قيمة المخزون (سعر التكلفة)</p>
                            </div>
                        </div>
                        <div className="stat-card green">
                            <div className="stat-icon green">📈</div>
                            <div className="stat-info">
                                <h3>{potentialProfit.toLocaleString()}</h3>
                                <p>الربح المحتمل (دينار)</p>
                            </div>
                        </div>
                        <div className="stat-card red">
                            <div className="stat-icon red">📦</div>
                            <div className="stat-info">
                                <h3>{products.reduce((sum, p) => sum + p.stock_quantity, 0)}</h3>
                                <p>إجمالي القطع</p>
                            </div>
                        </div>
                    </div>

                    {/* Inventory Table */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">📦 جرد المخزون الكامل</h3>
                        </div>
                        <div className="table-container">
                            <table>
                                <thead>
                                    <tr>
                                        <th>المنتج</th>
                                        <th>الفئة</th>
                                        <th>الكمية</th>
                                        <th>سعر التكلفة</th>
                                        <th>سعر البيع</th>
                                        <th>قيمة التكلفة</th>
                                        <th>قيمة السوق</th>
                                        <th>الربح المتوقع</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.map(p => {
                                        const cat = categoriesDB.getById(p.category_id)
                                        const costVal = p.purchase_price * p.stock_quantity
                                        const marketVal = p.sale_price * p.stock_quantity
                                        return (
                                            <tr key={p.product_id}>
                                                <td style={{ fontWeight: 600 }}>{p.name}</td>
                                                <td><span className="badge-status info">{cat?.name || '-'}</span></td>
                                                <td style={{ fontWeight: 700 }}>{p.stock_quantity}</td>
                                                <td>{p.purchase_price.toLocaleString()}</td>
                                                <td>{p.sale_price.toLocaleString()}</td>
                                                <td>{costVal.toLocaleString()}</td>
                                                <td style={{ fontWeight: 600 }}>{marketVal.toLocaleString()}</td>
                                                <td style={{ fontWeight: 700, color: 'var(--accent)' }}>{(marketVal - costVal).toLocaleString()}</td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                                <tfoot>
                                    <tr style={{ background: '#f1f5f9', fontWeight: 700 }}>
                                        <td colSpan={5}>المجموع</td>
                                        <td>{totalCostValue.toLocaleString()}</td>
                                        <td>{totalMarketValue.toLocaleString()}</td>
                                        <td style={{ color: 'var(--accent)' }}>{potentialProfit.toLocaleString()}</td>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>

                    {/* Category Breakdown */}
                    <div className="card" style={{ marginTop: 24 }}>
                        <div className="card-header">
                            <h3 className="card-title">📁 المخزون حسب الفئة</h3>
                        </div>
                        {(() => {
                            const categories = categoriesDB.getAll()
                            const catData = categories.map(cat => {
                                const catProducts = products.filter(p => p.category_id === cat.category_id)
                                return {
                                    name: cat.name,
                                    count: catProducts.length,
                                    qty: catProducts.reduce((s, p) => s + p.stock_quantity, 0),
                                    value: catProducts.reduce((s, p) => s + p.sale_price * p.stock_quantity, 0)
                                }
                            }).filter(c => c.count > 0)

                            return (
                                <ResponsiveContainer width="100%" height={300}>
                                    <BarChart data={catData}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="name" tick={{ fontFamily: 'Cairo', fontSize: 12 }} />
                                        <YAxis tick={{ fontFamily: 'Cairo', fontSize: 11 }} />
                                        <Tooltip contentStyle={{ fontFamily: 'Cairo', borderRadius: 8, border: 'none' }}
                                            formatter={(value: number) => [value.toLocaleString()]} />
                                        <Bar dataKey="value" name="القيمة (دينار)" fill="#1a237e" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="qty" name="الكمية" fill="#00c853" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            )
                        })()}
                    </div>
                </>
            )}
        </div>
    )
}
