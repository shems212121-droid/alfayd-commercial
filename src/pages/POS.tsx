import { useState, useRef, useEffect, useCallback } from 'react'
import { productsDB, salesDB, type Product, type SaleItem } from '../data/db'
import { formatDualPrice, getExchangeRate, convertToIQD } from '../data/currency'

interface CartItem {
    product: Product
    quantity: number
    discount: number
}

interface InvoiceData {
    items: CartItem[]
    totalIQD: number
    totalUSD: number
    payment: string
    customer: string
    date: string
    invoiceNo: string
    rate: number
}

// Audio beep functions
function playBeep(success: boolean) {
    try {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.frequency.value = success ? 800 : 300
        osc.type = success ? 'sine' : 'square'
        gain.gain.value = 0.3
        osc.start()
        osc.stop(ctx.currentTime + (success ? 0.15 : 0.3))
    } catch (e) {
        // Audio not available
    }
}

export default function POS() {
    const [barcodeInput, setBarcodeInput] = useState('')
    const [cart, setCart] = useState<CartItem[]>([])
    const [paymentMethod, setPaymentMethod] = useState<'نقدي' | 'آجل' | 'بطاقة'>('نقدي')
    const [customerName, setCustomerName] = useState('')
    const [toast, setToast] = useState<{ msg: string; type: string } | null>(null)
    const [invoiceData, setInvoiceData] = useState<InvoiceData | null>(null)
    const inputRef = useRef<HTMLInputElement>(null)
    const invoiceRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        inputRef.current?.focus()
    }, [])

    const showToast = useCallback((msg: string, type: string) => {
        setToast({ msg, type })
        setTimeout(() => setToast(null), 3000)
    }, [])

    const handleBarcodeScan = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && barcodeInput.trim()) {
            const product = productsDB.getByBarcode(barcodeInput.trim())
            if (!product) {
                playBeep(false)
                showToast('⚠️ المنتج غير مسجل في النظام!', 'error')
                setBarcodeInput('')
                return
            }
            if (product.stock_quantity <= 0) {
                playBeep(false)
                showToast('⚠️ المنتج نفذ من المخزون!', 'warning')
                setBarcodeInput('')
                return
            }
            playBeep(true)
            setCart(prev => {
                const existing = prev.find(item => item.product.product_id === product.product_id)
                if (existing) {
                    return prev.map(item =>
                        item.product.product_id === product.product_id
                            ? { ...item, quantity: item.quantity + 1 }
                            : item
                    )
                }
                return [...prev, { product, quantity: 1, discount: 0 }]
            })
            setBarcodeInput('')
            showToast(`✅ تمت إضافة: ${product.name}`, 'success')
        }
    }, [barcodeInput, showToast])

    const updateQty = (productId: string, delta: number) => {
        setCart(prev => prev.map(item => {
            if (item.product.product_id === productId) {
                const newQty = Math.max(1, item.quantity + delta)
                return { ...item, quantity: Math.min(newQty, item.product.stock_quantity) }
            }
            return item
        }))
    }

    const removeItem = (productId: string) => {
        setCart(prev => prev.filter(item => item.product.product_id !== productId))
    }

    // Calculate subtotal - convert everything to IQD for totaling
    const getItemTotalIQD = (item: CartItem) => {
        const priceIQD = convertToIQD(item.product.sale_price, item.product.currency || 'USD')
        return priceIQD * item.quantity - item.discount
    }

    const subtotalIQD = cart.reduce((sum, item) => sum + getItemTotalIQD(item), 0)
    const subtotalUSD = subtotalIQD / getExchangeRate()

    const completeSale = () => {
        if (cart.length === 0) return

        const saleItems: SaleItem[] = cart.map(item => ({
            item_id: Date.now().toString(36) + Math.random().toString(36).substr(2, 5),
            sale_id: '',
            product_id: item.product.product_id,
            quantity: item.quantity,
            unit_price: item.product.sale_price,
            discount: item.discount
        }))

        salesDB.add({
            customer_name: customerName || 'زبون',
            sale_date: new Date().toISOString(),
            total_price: subtotalIQD,
            payment_method: paymentMethod,
            items: saleItems
        })

        // Show invoice modal instead of downloading PDF
        setInvoiceData({
            items: [...cart],
            totalIQD: subtotalIQD,
            totalUSD: subtotalUSD,
            payment: paymentMethod,
            customer: customerName || 'زبون',
            date: new Date().toLocaleDateString('ar-IQ'),
            invoiceNo: Date.now().toString().slice(-6),
            rate: getExchangeRate(),
        })

        playBeep(true)
        showToast('✅ تم إتمام البيع بنجاح!', 'success')
        setCart([])
        setCustomerName('')
    }

    const printInvoice = () => {
        if (!invoiceRef.current) return
        const printContent = invoiceRef.current.innerHTML
        const printWindow = window.open('', '_blank', 'width=600,height=800')
        if (!printWindow) return
        printWindow.document.write(`
            <!DOCTYPE html>
            <html dir="rtl" lang="ar">
            <head>
                <meta charset="utf-8" />
                <title>فاتورة - مجمع الفيض التجاري</title>
                <style>
                    @import url('https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap');
                    @page {
                        size: A5 portrait;
                        margin: 8mm;
                    }
                    * { margin: 0; padding: 0; box-sizing: border-box; }
                    body {
                        font-family: 'Cairo', sans-serif;
                        direction: rtl;
                        width: 148mm;
                        min-height: 210mm;
                        padding: 6mm;
                        color: #1a1a1a;
                        font-size: 11px;
                    }
                    .invoice-header {
                        text-align: center;
                        border-bottom: 2px solid #1a237e;
                        padding-bottom: 8px;
                        margin-bottom: 10px;
                    }
                    .invoice-header h1 {
                        font-size: 18px;
                        color: #1a237e;
                        font-weight: 900;
                        margin-bottom: 2px;
                    }
                    .invoice-header p {
                        font-size: 10px;
                        color: #666;
                    }
                    .invoice-meta {
                        display: flex;
                        justify-content: space-between;
                        margin-bottom: 10px;
                        font-size: 10px;
                        color: #444;
                    }
                    .invoice-meta div { line-height: 1.8; }
                    table {
                        width: 100%;
                        border-collapse: collapse;
                        margin-bottom: 10px;
                        font-size: 10px;
                    }
                    thead th {
                        background: #1a237e;
                        color: white;
                        padding: 5px 6px;
                        text-align: center;
                        font-weight: 700;
                        font-size: 10px;
                    }
                    tbody td {
                        padding: 4px 6px;
                        text-align: center;
                        border-bottom: 1px solid #e2e8f0;
                        font-size: 10px;
                    }
                    tbody tr:nth-child(even) { background: #f8fafc; }
                    .invoice-total {
                        background: #f0f4ff;
                        border: 2px solid #1a237e;
                        border-radius: 8px;
                        padding: 10px 14px;
                        text-align: center;
                        margin-bottom: 10px;
                    }
                    .invoice-total .main {
                        font-size: 20px;
                        font-weight: 900;
                        color: #1a237e;
                    }
                    .invoice-total .sub {
                        font-size: 12px;
                        color: #4caf50;
                        font-weight: 700;
                    }
                    .invoice-footer {
                        text-align: center;
                        border-top: 1px dashed #ccc;
                        padding-top: 8px;
                        font-size: 9px;
                        color: #999;
                    }
                    @media print {
                        body { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
                    }
                </style>
            </head>
            <body>${printContent}</body>
            </html>
        `)
        printWindow.document.close()
        printWindow.focus()
        setTimeout(() => {
            printWindow.print()
        }, 400)
    }

    const closeInvoice = () => {
        setInvoiceData(null)
        inputRef.current?.focus()
    }

    return (
        <div>
            {/* Exchange Rate Info */}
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
                <span style={{ color: '#94a3b8', fontSize: '0.7rem' }}>| الأسعار معروضة بالعملتين</span>
            </div>

            <div className="pos-layout">
                {/* Left: Scanner & Product List */}
                <div>
                    {/* Barcode Scanner */}
                    <div className="card" style={{ marginBottom: 20 }}>
                        <div className="card-header">
                            <h3 className="card-title">📷 مسح الباركود</h3>
                            <span className="badge-status info">جاهز للمسح</span>
                        </div>
                        <div className="pos-scanner">
                            <input
                                ref={inputRef}
                                type="text"
                                className="barcode-input"
                                placeholder="امسح الباركود أو اكتب الرقم..."
                                value={barcodeInput}
                                onChange={e => setBarcodeInput(e.target.value)}
                                onKeyDown={handleBarcodeScan}
                                autoFocus
                            />
                        </div>
                        <p style={{ fontSize: '0.78rem', color: 'var(--text-light)', marginTop: 10, textAlign: 'center' }}>
                            💡 امسح الباركود بالماسح الضوئي أو اكتب الرقم واضغط Enter
                        </p>
                    </div>

                    {/* Quick Products */}
                    <div className="card">
                        <div className="card-header">
                            <h3 className="card-title">🔥 منتجات سريعة</h3>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
                            {productsDB.getAll().slice(0, 8).map(p => {
                                const dual = formatDualPrice(p.sale_price, p.currency || 'USD')
                                return (
                                    <button
                                        key={p.product_id}
                                        className="btn btn-outline"
                                        style={{ flexDirection: 'column', padding: '12px 8px', height: 'auto', fontSize: '0.78rem', textAlign: 'center' }}
                                        onClick={() => {
                                            if (p.stock_quantity <= 0) {
                                                playBeep(false)
                                                showToast('⚠️ المنتج نفذ من المخزون!', 'warning')
                                                return
                                            }
                                            playBeep(true)
                                            setCart(prev => {
                                                const ex = prev.find(i => i.product.product_id === p.product_id)
                                                if (ex) return prev.map(i => i.product.product_id === p.product_id ? { ...i, quantity: i.quantity + 1 } : i)
                                                return [...prev, { product: p, quantity: 1, discount: 0 }]
                                            })
                                            showToast(`✅ تمت إضافة: ${p.name}`, 'success')
                                        }}
                                    >
                                        <span style={{ fontSize: '1.5rem', marginBottom: 4 }}>📦</span>
                                        <span style={{ fontWeight: 600 }}>{p.name.substring(0, 20)}</span>
                                        <span style={{ color: 'var(--primary)', fontWeight: 700 }}>{dual.primary}</span>
                                        <span style={{ color: '#94a3b8', fontSize: '0.65rem' }}>{dual.secondary}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>
                </div>

                {/* Right: Cart */}
                <div className="pos-cart">
                    <div className="pos-cart-header">
                        <h3>🛒 سلة المشتريات ({cart.length})</h3>
                        {cart.length > 0 && (
                            <button className="btn btn-sm" style={{ background: 'rgba(255,255,255,0.2)', color: 'white' }}
                                onClick={() => setCart([])}>
                                🗑️ تفريغ
                            </button>
                        )}
                    </div>

                    <div className="pos-cart-items">
                        {cart.length === 0 ? (
                            <div className="empty-state">
                                <div className="empty-icon">🛒</div>
                                <h3>السلة فارغة</h3>
                                <p>امسح باركود المنتج لإضافته</p>
                            </div>
                        ) : (
                            cart.map(item => {
                                const cur = item.product.currency || 'USD'
                                const dual = formatDualPrice(item.product.sale_price, cur)
                                const itemTotalIQD = getItemTotalIQD(item)
                                return (
                                    <div className="pos-cart-item" key={item.product.product_id}>
                                        <div className="item-info">
                                            <div className="item-name">{item.product.name}</div>
                                            <div className="item-price">
                                                {dual.primary}
                                                <span style={{ fontSize: '0.7rem', color: '#94a3b8', marginRight: 6 }}>{dual.secondary}</span>
                                            </div>
                                        </div>
                                        <div className="qty-controls">
                                            <button onClick={() => updateQty(item.product.product_id, -1)}>-</button>
                                            <span>{item.quantity}</span>
                                            <button onClick={() => updateQty(item.product.product_id, 1)}>+</button>
                                        </div>
                                        <span style={{ fontWeight: 700, minWidth: 90, textAlign: 'left', fontSize: '0.85rem' }}>
                                            {itemTotalIQD.toLocaleString()} <span style={{ fontSize: '0.6rem', color: '#94a3b8' }}>د.ع</span>
                                        </span>
                                        <button className="btn-icon" style={{ color: 'var(--danger)', background: '#ffebee', borderRadius: '50%' }}
                                            onClick={() => removeItem(item.product.product_id)}>✕</button>
                                    </div>
                                )
                            })
                        )}
                    </div>

                    <div className="pos-cart-footer">
                        {/* Customer Name */}
                        <div style={{ marginBottom: 12 }}>
                            <input
                                type="text"
                                className="form-control"
                                placeholder="اسم الزبون (اختياري)"
                                value={customerName}
                                onChange={e => setCustomerName(e.target.value)}
                                style={{ fontSize: '0.85rem' }}
                            />
                        </div>

                        {/* Payment Method */}
                        <div className="payment-methods">
                            {(['نقدي', 'بطاقة', 'آجل'] as const).map(method => (
                                <button
                                    key={method}
                                    className={`payment-method ${paymentMethod === method ? 'selected' : ''}`}
                                    onClick={() => setPaymentMethod(method)}
                                >
                                    {method === 'نقدي' ? '💵' : method === 'بطاقة' ? '💳' : '📝'} {method}
                                </button>
                            ))}
                        </div>

                        {/* Total - Dual Currency */}
                        <div className="pos-total">
                            <span className="label">المجموع الكلي</span>
                            <div style={{ textAlign: 'left' }}>
                                <div className="amount">{subtotalIQD.toLocaleString()} د.ع</div>
                                <div style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.7)', fontWeight: 600 }}>
                                    ${subtotalUSD.toFixed(2)}
                                </div>
                            </div>
                        </div>

                        <button
                            className="pos-complete-btn"
                            onClick={completeSale}
                            disabled={cart.length === 0}
                        >
                            ✅ إتمام البيع
                        </button>
                    </div>
                </div>
            </div>

            {/* Toast */}
            {toast && <div className={`toast ${toast.type}`}>{toast.msg}</div>}

            {/* ====== INVOICE MODAL ====== */}
            {invoiceData && (
                <div style={{
                    position: 'fixed',
                    inset: 0,
                    background: 'rgba(0,0,0,0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 9999,
                    backdropFilter: 'blur(4px)',
                    padding: 16,
                }} onClick={closeInvoice}>
                    <div style={{
                        background: 'white',
                        borderRadius: 16,
                        width: '100%',
                        maxWidth: 520,
                        maxHeight: '95vh',
                        overflow: 'auto',
                        boxShadow: '0 25px 80px rgba(0,0,0,0.3)',
                        animation: 'fadeIn 0.3s ease',
                    }} onClick={e => e.stopPropagation()}>
                        {/* Modal Header (not printed) */}
                        <div style={{
                            padding: '16px 20px',
                            borderBottom: '1px solid #e2e8f0',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                        }}>
                            <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1a237e', margin: 0 }}>
                                🧾 الفاتورة
                            </h3>
                            <div style={{ display: 'flex', gap: 8 }}>
                                <button
                                    onClick={printInvoice}
                                    style={{
                                        padding: '8px 20px',
                                        background: 'linear-gradient(135deg, #1a237e, #1565c0)',
                                        color: 'white',
                                        border: 'none',
                                        borderRadius: 8,
                                        fontSize: '0.9rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        fontFamily: 'Cairo, sans-serif',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: 6,
                                    }}
                                >
                                    🖨️ طباعة
                                </button>
                                <button
                                    onClick={closeInvoice}
                                    style={{
                                        padding: '8px 14px',
                                        background: '#f1f5f9',
                                        color: '#64748b',
                                        border: 'none',
                                        borderRadius: 8,
                                        fontSize: '0.9rem',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        fontFamily: 'Cairo, sans-serif',
                                    }}
                                >
                                    ✕ إغلاق
                                </button>
                            </div>
                        </div>

                        {/* Invoice Content (this is what gets printed) */}
                        <div ref={invoiceRef} style={{ padding: '16px 20px' }}>
                            {/* Header */}
                            <div className="invoice-header" style={{
                                textAlign: 'center',
                                borderBottom: '2px solid #1a237e',
                                paddingBottom: 8,
                                marginBottom: 12,
                            }}>
                                <h1 style={{ fontSize: '1.3rem', color: '#1a237e', fontWeight: 900, marginBottom: 2 }}>
                                    مجمع الفيض التجاري
                                </h1>
                                <p style={{ fontSize: '0.75rem', color: '#666', margin: 0 }}>
                                    Al-Fayd Commercial Complex — فاتورة مبيعات
                                </p>
                            </div>

                            {/* Meta Info */}
                            <div style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                marginBottom: 12,
                                fontSize: '0.78rem',
                                color: '#444',
                            }}>
                                <div style={{ lineHeight: 1.9 }}>
                                    <div>📅 التاريخ: <strong>{invoiceData.date}</strong></div>
                                    <div>👤 الزبون: <strong>{invoiceData.customer}</strong></div>
                                </div>
                                <div style={{ lineHeight: 1.9, textAlign: 'left' }}>
                                    <div>🔢 رقم الفاتورة: <strong>{invoiceData.invoiceNo}</strong></div>
                                    <div>💳 الدفع: <strong>{invoiceData.payment}</strong></div>
                                </div>
                            </div>

                            {/* Exchange rate */}
                            <div style={{
                                background: '#f8fafc',
                                borderRadius: 6,
                                padding: '4px 10px',
                                marginBottom: 10,
                                fontSize: '0.7rem',
                                color: '#64748b',
                                textAlign: 'center',
                            }}>
                                💱 سعر الصرف: $1 = {invoiceData.rate.toLocaleString()} د.ع
                            </div>

                            {/* Items Table */}
                            <table style={{
                                width: '100%',
                                borderCollapse: 'collapse',
                                marginBottom: 12,
                                fontSize: '0.78rem',
                            }}>
                                <thead>
                                    <tr>
                                        <th style={{ background: '#1a237e', color: 'white', padding: '6px 8px', fontWeight: 700, textAlign: 'center' }}>#</th>
                                        <th style={{ background: '#1a237e', color: 'white', padding: '6px 8px', fontWeight: 700, textAlign: 'right' }}>المنتج</th>
                                        <th style={{ background: '#1a237e', color: 'white', padding: '6px 8px', fontWeight: 700, textAlign: 'center' }}>الكمية</th>
                                        <th style={{ background: '#1a237e', color: 'white', padding: '6px 8px', fontWeight: 700, textAlign: 'center' }}>السعر ($)</th>
                                        <th style={{ background: '#1a237e', color: 'white', padding: '6px 8px', fontWeight: 700, textAlign: 'center' }}>الإجمالي (د.ع)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {invoiceData.items.map((item, i) => {
                                        const cur = item.product.currency || 'USD'
                                        const priceIQD = convertToIQD(item.product.sale_price, cur)
                                        const lineTotal = priceIQD * item.quantity
                                        const priceUSD = cur === 'USD' ? item.product.sale_price : item.product.sale_price / invoiceData.rate
                                        return (
                                            <tr key={i} style={{ borderBottom: '1px solid #e2e8f0', background: i % 2 === 0 ? 'white' : '#f8fafc' }}>
                                                <td style={{ padding: '5px 8px', textAlign: 'center' }}>{i + 1}</td>
                                                <td style={{ padding: '5px 8px', textAlign: 'right', fontWeight: 600 }}>{item.product.name}</td>
                                                <td style={{ padding: '5px 8px', textAlign: 'center' }}>{item.quantity}</td>
                                                <td style={{ padding: '5px 8px', textAlign: 'center' }}>${priceUSD.toFixed(2)}</td>
                                                <td style={{ padding: '5px 8px', textAlign: 'center', fontWeight: 700 }}>{lineTotal.toLocaleString()}</td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>

                            {/* Total Box */}
                            <div style={{
                                background: '#f0f4ff',
                                border: '2px solid #1a237e',
                                borderRadius: 10,
                                padding: '12px 16px',
                                textAlign: 'center',
                                marginBottom: 12,
                            }}>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', marginBottom: 4 }}>المجموع الكلي</div>
                                <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1a237e' }}>
                                    {invoiceData.totalIQD.toLocaleString()} د.ع
                                </div>
                                <div style={{ fontSize: '0.95rem', color: '#4caf50', fontWeight: 700 }}>
                                    ${invoiceData.totalUSD.toFixed(2)}
                                </div>
                            </div>

                            {/* Footer */}
                            <div style={{
                                textAlign: 'center',
                                borderTop: '1px dashed #ccc',
                                paddingTop: 8,
                                fontSize: '0.7rem',
                                color: '#999',
                            }}>
                                شكراً لتعاملكم معنا — مجمع الفيض التجاري ❤️
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    )
}
