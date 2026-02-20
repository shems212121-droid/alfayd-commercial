import { useState, useEffect } from 'react'
import { purchasesDB, suppliersDB, productsDB, type Purchase, type Supplier, type Product } from '../data/db'

export default function Purchases() {
    const [purchases, setPurchases] = useState<Purchase[]>([])
    const [suppliers, setSuppliers] = useState<Supplier[]>([])
    const [products, setProducts] = useState<Product[]>([])
    const [showModal, setShowModal] = useState(false)
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null)

    const [form, setForm] = useState({
        supplier_id: '',
        items: [{ product_id: '', quantity: 1, unit_cost: 0 }]
    })

    const reload = () => {
        setPurchases(purchasesDB.getAll())
        setSuppliers(suppliersDB.getAll())
        setProducts(productsDB.getAll())
    }

    useEffect(() => { reload() }, [])

    const addItem = () => {
        setForm(prev => ({
            ...prev,
            items: [...prev.items, { product_id: '', quantity: 1, unit_cost: 0 }]
        }))
    }

    const removeItem = (index: number) => {
        setForm(prev => ({
            ...prev,
            items: prev.items.filter((_, i) => i !== index)
        }))
    }

    const updateItem = (index: number, field: string, value: string | number) => {
        setForm(prev => ({
            ...prev,
            items: prev.items.map((item, i) => {
                if (i === index) {
                    const updated = { ...item, [field]: value }
                    // Auto-fill unit cost when product is selected
                    if (field === 'product_id') {
                        const product = productsDB.getById(value as string)
                        if (product) updated.unit_cost = product.purchase_price
                    }
                    return updated
                }
                return item
            })
        }))
    }

    const totalAmount = form.items.reduce((sum, item) => sum + (item.quantity * item.unit_cost), 0)

    const savePurchase = () => {
        if (!form.supplier_id || form.items.some(i => !i.product_id)) {
            setToast({ msg: '⚠️ يرجى اختيار المورد وتحديد المنتجات', type: 'warning' })
            setTimeout(() => setToast(null), 3000)
            return
        }

        const items = form.items.map(item => ({
            item_id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            purchase_id: '',
            product_id: item.product_id,
            quantity: Number(item.quantity),
            unit_cost: Number(item.unit_cost)
        }))

        purchasesDB.add({
            supplier_id: form.supplier_id,
            purchase_date: new Date().toISOString(),
            total_amount: totalAmount,
            items
        })

        setToast({ msg: '✅ تم تسجيل عملية الشراء وتحديث المخزون', type: 'success' })
        setTimeout(() => setToast(null), 3000)
        setShowModal(false)
        setForm({ supplier_id: '', items: [{ product_id: '', quantity: 1, unit_cost: 0 }] })
        reload()
    }

    const deletePurchase = (id: string) => {
        if (confirm('هل أنت متأكد من حذف عملية الشراء هذه؟')) {
            purchasesDB.delete(id)
            setToast({ msg: '✅ تم الحذف', type: 'success' })
            setTimeout(() => setToast(null), 3000)
            reload()
        }
    }

    return (
        <div>
            <div className="toolbar">
                <h3 style={{ fontWeight: 700 }}>📋 سجل المشتريات</h3>
                <div className="spacer" />
                <button className="btn btn-primary" onClick={() => { setForm({ supplier_id: suppliers[0]?.supplier_id || '', items: [{ product_id: '', quantity: 1, unit_cost: 0 }] }); setShowModal(true) }}>
                    ➕ عملية شراء جديدة
                </button>
            </div>

            {/* Stats */}
            <div className="stats-grid">
                <div className="stat-card blue">
                    <div className="stat-icon blue">📋</div>
                    <div className="stat-info">
                        <h3>{purchases.length}</h3>
                        <p>إجمالي عمليات الشراء</p>
                    </div>
                </div>
                <div className="stat-card green">
                    <div className="stat-icon green">💰</div>
                    <div className="stat-info">
                        <h3>{purchases.reduce((s, p) => s + p.total_amount, 0).toLocaleString()}</h3>
                        <p>إجمالي المبالغ (دينار)</p>
                    </div>
                </div>
            </div>

            {/* Purchases Table */}
            <div className="card">
                <div className="table-container">
                    <table>
                        <thead>
                            <tr>
                                <th>رقم العملية</th>
                                <th>المورد</th>
                                <th>التاريخ</th>
                                <th>عدد الأصناف</th>
                                <th>المبلغ الإجمالي</th>
                                <th>إجراءات</th>
                            </tr>
                        </thead>
                        <tbody>
                            {purchases.sort((a, b) => new Date(b.purchase_date).getTime() - new Date(a.purchase_date).getTime()).map(p => {
                                const supplier = suppliersDB.getById(p.supplier_id)
                                return (
                                    <tr key={p.purchase_id}>
                                        <td><code style={{ background: '#f1f5f9', padding: '2px 8px', borderRadius: 4, fontSize: '0.8rem' }}>{p.purchase_id.substring(0, 8)}</code></td>
                                        <td style={{ fontWeight: 600 }}>{supplier?.supplier_name || 'غير معروف'}</td>
                                        <td>{new Date(p.purchase_date).toLocaleDateString('ar-IQ')}</td>
                                        <td><span className="badge-status info">{p.items.length} صنف</span></td>
                                        <td style={{ fontWeight: 700, color: 'var(--primary)' }}>{p.total_amount.toLocaleString()} د.ع</td>
                                        <td>
                                            <button className="btn-icon" style={{ color: 'var(--danger)' }} onClick={() => deletePurchase(p.purchase_id)}>🗑️</button>
                                        </td>
                                    </tr>
                                )
                            })}
                        </tbody>
                    </table>
                    {purchases.length === 0 && (
                        <div className="empty-state">
                            <div className="empty-icon">📋</div>
                            <h3>لا توجد عمليات شراء</h3>
                            <p>سجّل عمليات شراء جديدة لتحديث المخزون</p>
                        </div>
                    )}
                </div>
            </div>

            {/* New Purchase Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" style={{ maxWidth: 700 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>➕ عملية شراء جديدة</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>المورد *</label>
                                <select className="form-control" value={form.supplier_id} onChange={e => setForm(p => ({ ...p, supplier_id: e.target.value }))}>
                                    <option value="">-- اختر المورد --</option>
                                    {suppliers.map(s => <option key={s.supplier_id} value={s.supplier_id}>{s.supplier_name}</option>)}
                                </select>
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                                    <label style={{ fontWeight: 700, fontSize: '0.9rem' }}>الأصناف</label>
                                    <button className="btn btn-outline btn-sm" onClick={addItem}>➕ إضافة صنف</button>
                                </div>

                                {form.items.map((item, i) => (
                                    <div key={i} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr auto', gap: 10, marginBottom: 10, alignItems: 'end' }}>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            {i === 0 && <label>المنتج</label>}
                                            <select className="form-control" value={item.product_id} onChange={e => updateItem(i, 'product_id', e.target.value)}>
                                                <option value="">-- اختر --</option>
                                                {products.map(p => <option key={p.product_id} value={p.product_id}>{p.name}</option>)}
                                            </select>
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            {i === 0 && <label>الكمية</label>}
                                            <input className="form-control" type="number" min="1" value={item.quantity} onChange={e => updateItem(i, 'quantity', +e.target.value)} />
                                        </div>
                                        <div className="form-group" style={{ marginBottom: 0 }}>
                                            {i === 0 && <label>سعر الوحدة</label>}
                                            <input className="form-control" type="number" value={item.unit_cost} onChange={e => updateItem(i, 'unit_cost', +e.target.value)} />
                                        </div>
                                        {form.items.length > 1 && (
                                            <button className="btn-icon" style={{ color: 'var(--danger)', marginBottom: 2 }} onClick={() => removeItem(i)}>✕</button>
                                        )}
                                    </div>
                                ))}
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '16px', background: '#e3f2fd', borderRadius: 8, fontWeight: 700 }}>
                                <span>المبلغ الإجمالي</span>
                                <span style={{ color: 'var(--primary)', fontSize: '1.2rem' }}>{totalAmount.toLocaleString()} د.ع</span>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-primary" onClick={savePurchase}>✅ تأكيد الشراء</button>
                            <button className="btn btn-outline" onClick={() => setShowModal(false)}>إلغاء</button>
                        </div>
                    </div>
                </div>
            )}

            {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
        </div>
    )
}
