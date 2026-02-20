import { useState, useEffect, useRef } from 'react'
import { productsDB, categoriesDB, type Product, type Category } from '../data/db'
import { formatPrice, formatDualPrice, getExchangeRate, type CurrencyCode } from '../data/currency'
import QRCode from 'qrcode'

export default function Inventory() {
    const [products, setProducts] = useState<Product[]>([])
    const [categories, setCategories] = useState<Category[]>([])
    const [search, setSearch] = useState('')
    const [filterCat, setFilterCat] = useState('all')
    const [showModal, setShowModal] = useState(false)
    const [editProduct, setEditProduct] = useState<Product | null>(null)
    const [showQR, setShowQR] = useState<Product | null>(null)
    const [qrDataUrl, setQrDataUrl] = useState('')
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)

    const reload = () => {
        setProducts(productsDB.getAll())
        setCategories(categoriesDB.getAll())
    }

    useEffect(() => { reload() }, [])

    useEffect(() => {
        if (showQR && canvasRef.current) {
            const productUrl = `${window.location.origin}/product/${showQR.barcode}`
            QRCode.toCanvas(canvasRef.current, productUrl, {
                width: 250, margin: 2,
                color: { dark: '#1a237e', light: '#ffffff' }
            })
            QRCode.toDataURL(productUrl, {
                width: 300, margin: 2,
                color: { dark: '#1a237e', light: '#ffffff' }
            }).then(url => setQrDataUrl(url))
        }
    }, [showQR])

    const filtered = products.filter(p => {
        const matchSearch = p.name.includes(search) || p.barcode.includes(search) || p.description.includes(search)
        const matchCat = filterCat === 'all' || p.category_id === filterCat
        return matchSearch && matchCat
    })

    const [form, setForm] = useState({
        name: '', barcode: '', category_id: '', description: '',
        purchase_price: 0, sale_price: 0, currency: 'USD' as CurrencyCode,
        stock_quantity: 0, min_stock_level: 5, warranty_period: '', image_url: '', serial_numbers: ''
    })

    const openAdd = () => {
        setEditProduct(null)
        setForm({
            name: '', barcode: '', category_id: categories[0]?.category_id || '', description: '',
            purchase_price: 0, sale_price: 0, currency: 'USD',
            stock_quantity: 0, min_stock_level: 5, warranty_period: '', image_url: '', serial_numbers: ''
        })
        setShowModal(true)
    }

    const openEdit = (p: Product) => {
        setEditProduct(p)
        setForm({
            name: p.name, barcode: p.barcode, category_id: p.category_id, description: p.description,
            purchase_price: p.purchase_price, sale_price: p.sale_price, currency: p.currency || 'USD',
            stock_quantity: p.stock_quantity, min_stock_level: p.min_stock_level, warranty_period: p.warranty_period,
            image_url: p.image_url, serial_numbers: p.serial_numbers.join(', ')
        })
        setShowModal(true)
    }

    const saveProduct = () => {
        if (!form.name || !form.barcode) {
            setToast({ msg: '⚠️ يرجى ملء الاسم والباركود', type: 'warning' })
            setTimeout(() => setToast(null), 3000)
            return
        }
        const data = {
            name: form.name, barcode: form.barcode, category_id: form.category_id,
            description: form.description, purchase_price: Number(form.purchase_price),
            sale_price: Number(form.sale_price), currency: form.currency,
            stock_quantity: Number(form.stock_quantity), min_stock_level: Number(form.min_stock_level),
            warranty_period: form.warranty_period, image_url: form.image_url,
            serial_numbers: form.serial_numbers.split(',').map(s => s.trim()).filter(Boolean)
        }
        if (editProduct) {
            productsDB.update(editProduct.product_id, data)
            setToast({ msg: '✅ تم تحديث المنتج', type: 'success' })
        } else {
            productsDB.add(data)
            setToast({ msg: '✅ تمت إضافة المنتج', type: 'success' })
        }
        setTimeout(() => setToast(null), 3000)
        setShowModal(false)
        reload()
    }

    const deleteProduct = (id: string) => {
        if (confirm('هل أنت متأكد من حذف هذا المنتج؟')) {
            productsDB.delete(id)
            setToast({ msg: '✅ تم حذف المنتج', type: 'success' })
            setTimeout(() => setToast(null), 3000)
            reload()
        }
    }

    const generateBarcode = () => {
        const newBarcode = '628' + Date.now().toString().slice(-10)
        setForm(prev => ({ ...prev, barcode: newBarcode }))
    }

    const printQR = () => {
        if (!qrDataUrl || !showQR) return
        const productUrl = `${window.location.origin}/product/${showQR.barcode}`
        const dual = formatDualPrice(showQR.sale_price, showQR.currency || 'USD')
        const win = window.open('', '_blank')
        if (win) {
            win.document.write(`<html><body style="text-align:center;padding:40px;font-family:Cairo,sans-serif;direction:rtl">
        <h2 style="color:#1a237e;margin-bottom:8px">${showQR.name}</h2>
        <p style="font-size:1.3rem;font-weight:700;color:#4caf50;margin:4px 0">${dual.primary}</p>
        <p style="font-size:0.9rem;color:#666;margin:4px 0">${dual.secondary}</p>
        <img src="${qrDataUrl}" style="margin:16px auto;display:block" />
        <p style="font-size:0.8rem;color:#888;margin-top:12px">امسح رمز QR لمعرفة تفاصيل المنتج</p>
        <p style="font-size:0.7rem;color:#aaa">${productUrl}</p>
        <script>setTimeout(()=>{window.print();window.close();},500);<\/script>
      </body></html>`)
        }
    }

    const getStockLevel = (p: Product) => {
        const ratio = p.stock_quantity / Math.max(p.min_stock_level * 3, 1)
        if (ratio <= 0.3) return 'low'
        if (ratio <= 0.7) return 'medium'
        return 'high'
    }

    const PriceCell = ({ price, currency }: { price: number; currency: CurrencyCode }) => {
        const dual = formatDualPrice(price, currency || 'USD')
        return (
            <div>
                <div style={{ fontWeight: 700, color: 'var(--primary)' }}>{dual.primary}</div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-light)' }}>{dual.secondary}</div>
            </div>
        )
    }

    return (
        <div>
            {/* Exchange Rate Bar */}
            <div style={{
                background: 'linear-gradient(135deg, #e8eaf6, #f3e5f5)',
                borderRadius: 10,
                padding: '8px 16px',
                marginBottom: 12,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                fontSize: '0.8rem',
                color: '#1a237e'
            }}>
                💱 سعر الصرف: <strong>$1 = {getExchangeRate().toLocaleString()} د.ع</strong>
                <span style={{ color: '#94a3b8', fontSize: '0.7rem' }}>| يتم عرض السعرين تلقائياً</span>
            </div>

            {/* Toolbar */}
            <div className="toolbar">
                <div className="search-bar" style={{ flex: 1, marginBottom: 0 }}>
                    <input
                        type="text"
                        placeholder="🔍 بحث بالاسم أو الباركود..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <button className="btn btn-primary" onClick={openAdd}>
                    ➕ إضافة منتج
                </button>
            </div>

            {/* Category Filters */}
            <div className="filter-tabs">
                <button className={`filter-tab ${filterCat === 'all' ? 'active' : ''}`} onClick={() => setFilterCat('all')}>
                    الكل ({products.length})
                </button>
                {categories.map(cat => {
                    const count = products.filter(p => p.category_id === cat.category_id).length
                    return (
                        <button key={cat.category_id}
                            className={`filter-tab ${filterCat === cat.category_id ? 'active' : ''}`}
                            onClick={() => setFilterCat(cat.category_id)}>
                            {cat.name} ({count})
                        </button>
                    )
                })}
            </div>

            {/* Products Table */}
            <div className="card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>المنتج</th>
                                <th>الباركود</th>
                                <th>الفئة</th>
                                <th>العملة</th>
                                <th>سعر الشراء</th>
                                <th>سعر البيع</th>
                                <th>المخزون</th>
                                <th>إجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map(p => {
                                const cat = categoriesDB.getById(p.category_id)
                                const level = getStockLevel(p)
                                const cur = p.currency || 'USD'
                                return (
                                    <tr key={p.product_id}>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{p.name}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--text-light)' }}>{p.description.substring(0, 50)}...</div>
                                        </td>
                                        <td><code style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: 4, fontSize: '0.8rem' }}>{p.barcode}</code></td>
                                        <td><span className="badge-status info">{cat?.name || '-'}</span></td>
                                        <td>
                                            <span className={`badge-status ${cur === 'USD' ? 'success' : 'warning'}`}
                                                style={{ fontSize: '0.7rem' }}>
                                                {cur === 'USD' ? '💵 دولار' : '🏦 دينار'}
                                            </span>
                                        </td>
                                        <td><PriceCell price={p.purchase_price} currency={cur} /></td>
                                        <td><PriceCell price={p.sale_price} currency={cur} /></td>
                                        <td>
                                            <div style={{ fontWeight: 600 }}>{p.stock_quantity}</div>
                                            <div className="stock-bar">
                                                <div className={`stock-bar-fill ${level}`}
                                                    style={{ width: `${Math.min(100, (p.stock_quantity / Math.max(p.min_stock_level * 3, 1)) * 100)}%` }} />
                                            </div>
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: 6 }}>
                                                <button className="btn-icon btn-outline" title="تعديل" onClick={() => openEdit(p)}>✏️</button>
                                                <button className="btn-icon btn-outline" title="رمز QR" onClick={() => setShowQR(p)}>📱</button>
                                                <button className="btn-icon" style={{ color: 'var(--danger)' }} title="حذف" onClick={() => deleteProduct(p.product_id)}>🗑️</button>
                                            </div>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                    {filtered.length === 0 && (
                        <div className="empty-state">
                            <div className="empty-icon">📦</div>
                            <h3>لا توجد منتجات</h3>
                            <p>أضف منتجات جديدة أو عدّل البحث</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{editProduct ? '✏️ تعديل المنتج' : '➕ إضافة منتج جديد'}</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-row">
                                <div className="form-group">
                                    <label>اسم المنتج *</label>
                                    <input className="form-control" value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="مثال: ثلاجة سامسونج" />
                                </div>
                                <div className="form-group">
                                    <label>الباركود *</label>
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <input className="form-control" value={form.barcode} onChange={e => setForm(p => ({ ...p, barcode: e.target.value }))} placeholder="رقم الباركود" />
                                        <button className="btn btn-outline btn-sm" onClick={generateBarcode} title="توليد رقم">🔄</button>
                                    </div>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>الفئة</label>
                                    <select className="form-control" value={form.category_id} onChange={e => setForm(p => ({ ...p, category_id: e.target.value }))}>
                                        {categories.map(c => <option key={c.category_id} value={c.category_id}>{c.name}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label>💱 العملة</label>
                                    <select className="form-control" value={form.currency}
                                        onChange={e => setForm(p => ({ ...p, currency: e.target.value as CurrencyCode }))}
                                        style={{ fontWeight: 700, color: form.currency === 'USD' ? '#4caf50' : '#1a237e' }}>
                                        <option value="USD">💵 دولار أمريكي (USD)</option>
                                        <option value="IQD">🏦 دينار عراقي (IQD)</option>
                                    </select>
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>سعر الشراء ({form.currency === 'USD' ? '$' : 'د.ع'})</label>
                                    <input className="form-control" type="number" value={form.purchase_price} onChange={e => setForm(p => ({ ...p, purchase_price: +e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>سعر البيع ({form.currency === 'USD' ? '$' : 'د.ع'})</label>
                                    <input className="form-control" type="number" value={form.sale_price} onChange={e => setForm(p => ({ ...p, sale_price: +e.target.value }))} />
                                </div>
                            </div>
                            {/* Live conversion preview */}
                            {form.sale_price > 0 && (
                                <div style={{
                                    background: '#f0fdf4',
                                    border: '1px solid #bbf7d0',
                                    borderRadius: 8,
                                    padding: '10px 14px',
                                    marginBottom: 12,
                                    fontSize: '0.85rem',
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center'
                                }}>
                                    <span>💱 سعر البيع المعادل:</span>
                                    <strong style={{ color: '#166534' }}>
                                        {form.currency === 'USD'
                                            ? `${(form.sale_price * getExchangeRate()).toLocaleString()} د.ع`
                                            : `$${(form.sale_price / getExchangeRate()).toFixed(2)}`
                                        }
                                    </strong>
                                </div>
                            )}
                            <div className="form-group">
                                <label>المواصفات</label>
                                <textarea className="form-control" rows={3} value={form.description} onChange={e => setForm(p => ({ ...p, description: e.target.value }))} placeholder="المواصفات التقنية للمنتج..." />
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>الكمية المتوفرة</label>
                                    <input className="form-control" type="number" value={form.stock_quantity} onChange={e => setForm(p => ({ ...p, stock_quantity: +e.target.value }))} />
                                </div>
                                <div className="form-group">
                                    <label>حد التنبيه (الحد الأدنى)</label>
                                    <input className="form-control" type="number" value={form.min_stock_level} onChange={e => setForm(p => ({ ...p, min_stock_level: +e.target.value }))} />
                                </div>
                            </div>
                            <div className="form-row">
                                <div className="form-group">
                                    <label>مدة الضمان</label>
                                    <input className="form-control" value={form.warranty_period} onChange={e => setForm(p => ({ ...p, warranty_period: e.target.value }))} placeholder="مثال: سنتان" />
                                </div>
                                <div className="form-group">
                                    <label>الأرقام التسلسلية (مفصولة بفاصلة)</label>
                                    <input className="form-control" value={form.serial_numbers} onChange={e => setForm(p => ({ ...p, serial_numbers: e.target.value }))} placeholder="SN-001, SN-002, ..." />
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-primary" onClick={saveProduct}>
                                {editProduct ? '💾 حفظ التعديلات' : '➕ إضافة'}
                            </button>
                            <button className="btn btn-outline" onClick={() => setShowModal(false)}>إلغاء</button>
                        </div>
                    </div>
                </div>
            )}

            {/* QR Code Modal */}
            {showQR && (
                <div className="modal-overlay" onClick={() => setShowQR(null)}>
                    <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>📱 رمز QR للمنتج</h2>
                            <button className="modal-close" onClick={() => setShowQR(null)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div style={{ textAlign: 'center', padding: '10px 0' }}>
                                <h3 style={{ marginBottom: 8, fontSize: '1.1rem', color: '#1a237e' }}>{showQR.name}</h3>
                                {(() => {
                                    const dual = formatDualPrice(showQR.sale_price, showQR.currency || 'USD')
                                    return (<>
                                        <p style={{ color: '#4caf50', fontWeight: 700, fontSize: '1.2rem', margin: '4px 0' }}>
                                            {dual.primary}
                                        </p>
                                        <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: '0 0 16px' }}>
                                            {dual.secondary}
                                        </p>
                                    </>)
                                })()}
                                <div style={{
                                    background: 'white', padding: 20, borderRadius: 16,
                                    display: 'inline-block', boxShadow: '0 4px 20px rgba(0,0,0,0.08)',
                                    border: '2px solid #e2e8f0'
                                }}>
                                    <canvas ref={canvasRef}></canvas>
                                </div>
                                <p style={{ marginTop: 14, fontSize: '0.8rem', color: '#94a3b8', lineHeight: 1.6, padding: '0 10px' }}>
                                    📱 يمكن للزبون مسح رمز QR بكاميرا الهاتف<br />لمعرفة تفاصيل وسعر المنتج
                                </p>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-primary" onClick={printQR}>🖨️ طباعة QR</button>
                            <button className="btn btn-outline" onClick={() => setShowQR(null)}>إغلاق</button>
                        </div>
                    </div>
                </div>
            )}

            {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
        </div>
    )
}
