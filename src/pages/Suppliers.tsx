import { useState, useEffect } from 'react'
import { suppliersDB, type Supplier } from '../data/db'

export default function Suppliers() {
    const [suppliers, setSuppliers] = useState<Supplier[]>([])
    const [showModal, setShowModal] = useState(false)
    const [editSupplier, setEditSupplier] = useState<Supplier | null>(null)
    const [search, setSearch] = useState('')
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null)

    const [form, setForm] = useState({ supplier_name: '', phone: '', address: '' })

    const reload = () => setSuppliers(suppliersDB.getAll())
    useEffect(() => { reload() }, [])

    const openAdd = () => {
        setEditSupplier(null)
        setForm({ supplier_name: '', phone: '', address: '' })
        setShowModal(true)
    }

    const openEdit = (s: Supplier) => {
        setEditSupplier(s)
        setForm({ supplier_name: s.supplier_name, phone: s.phone, address: s.address })
        setShowModal(true)
    }

    const save = () => {
        if (!form.supplier_name) {
            setToast({ msg: '⚠️ يرجى إدخال اسم المورد', type: 'warning' })
            setTimeout(() => setToast(null), 3000)
            return
        }
        if (editSupplier) {
            suppliersDB.update(editSupplier.supplier_id, form)
            setToast({ msg: '✅ تم تحديث بيانات المورد', type: 'success' })
        } else {
            suppliersDB.add(form)
            setToast({ msg: '✅ تمت إضافة المورد', type: 'success' })
        }
        setTimeout(() => setToast(null), 3000)
        setShowModal(false)
        reload()
    }

    const deleteSupplier = (id: string) => {
        if (confirm('هل أنت متأكد من حذف هذا المورد؟')) {
            suppliersDB.delete(id)
            setToast({ msg: '✅ تم حذف المورد', type: 'success' })
            setTimeout(() => setToast(null), 3000)
            reload()
        }
    }

    const filtered = suppliers.filter(s =>
        s.supplier_name.includes(search) || s.phone.includes(search) || s.address.includes(search)
    )

    return (
        <div>
            <div className="toolbar">
                <div className="search-bar" style={{ flex: 1, marginBottom: 0 }}>
                    <input type="text" placeholder="🔍 بحث عن مورد..." value={search} onChange={e => setSearch(e.target.value)} />
                </div>
                <button className="btn btn-primary" onClick={openAdd}>➕ إضافة مورد</button>
            </div>

            {/* Stats */}
            <div className="stats-grid" style={{ marginBottom: 20 }}>
                <div className="stat-card blue">
                    <div className="stat-icon blue">🏭</div>
                    <div className="stat-info">
                        <h3>{suppliers.length}</h3>
                        <p>إجمالي الموردين</p>
                    </div>
                </div>
            </div>

            {/* Suppliers Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
                {filtered.map(s => (
                    <div className="card" key={s.supplier_id} style={{ position: 'relative' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                            <div style={{
                                width: 50, height: 50, borderRadius: '50%',
                                background: 'linear-gradient(135deg, #1a237e, #3949ab)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: 'white', fontSize: '1.3rem', fontWeight: 700
                            }}>
                                {s.supplier_name.charAt(0)}
                            </div>
                            <div>
                                <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>{s.supplier_name}</h3>
                                <p style={{ fontSize: '0.82rem', color: 'var(--text-light)' }}>مورد</p>
                            </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                                <span>📞</span>
                                <span style={{ color: 'var(--text-secondary)' }}>{s.phone || 'غير متوفر'}</span>
                            </div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.88rem' }}>
                                <span>📍</span>
                                <span style={{ color: 'var(--text-secondary)' }}>{s.address || 'غير متوفر'}</span>
                            </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-outline btn-sm" onClick={() => openEdit(s)}>✏️ تعديل</button>
                            <button className="btn btn-sm" style={{ color: 'var(--danger)', background: '#ffebee' }} onClick={() => deleteSupplier(s.supplier_id)}>🗑️ حذف</button>
                        </div>
                    </div>
                ))}
            </div>

            {filtered.length === 0 && (
                <div className="card">
                    <div className="empty-state">
                        <div className="empty-icon">🏭</div>
                        <h3>لا يوجد موردين</h3>
                        <p>أضف موردين جدد لإدارة المشتريات</p>
                    </div>
                </div>
            )}

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={() => setShowModal(false)}>
                    <div className="modal" style={{ maxWidth: 500 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>{editSupplier ? '✏️ تعديل المورد' : '➕ إضافة مورد جديد'}</h2>
                            <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div className="form-group">
                                <label>اسم الشركة / المورد *</label>
                                <input className="form-control" value={form.supplier_name} onChange={e => setForm(p => ({ ...p, supplier_name: e.target.value }))} placeholder="مثال: شركة الإلكترونيات المتحدة" />
                            </div>
                            <div className="form-group">
                                <label>رقم الهاتف</label>
                                <input className="form-control" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="05xxxxxxxx" />
                            </div>
                            <div className="form-group">
                                <label>العنوان</label>
                                <input className="form-control" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} placeholder="المدينة - الشارع" />
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-primary" onClick={save}>{editSupplier ? '💾 حفظ' : '➕ إضافة'}</button>
                            <button className="btn btn-outline" onClick={() => setShowModal(false)}>إلغاء</button>
                        </div>
                    </div>
                </div>
            )}

            {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}
        </div>
    )
}
