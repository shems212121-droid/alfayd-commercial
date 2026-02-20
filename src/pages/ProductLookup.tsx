import { useState, useEffect, useRef } from 'react'
import { useParams, useSearchParams } from 'react-router-dom'
import { productsDB, categoriesDB, type Product } from '../data/db'
import { formatDualPrice, getExchangeRate } from '../data/currency'

export default function ProductLookup() {
    const { barcode } = useParams()
    const [searchParams] = useSearchParams()
    const [product, setProduct] = useState<Product | null>(null)
    const [notFound, setNotFound] = useState(false)
    const [manualCode, setManualCode] = useState('')
    const [scanning, setScanning] = useState(false)
    const videoRef = useRef<HTMLVideoElement>(null)

    useEffect(() => {
        const code = barcode || searchParams.get('code')
        if (code) {
            lookupProduct(code)
        }
    }, [barcode, searchParams])

    const lookupProduct = (code: string) => {
        const products = productsDB.getAll()
        const found = products.find(p => p.barcode === code)
        if (found) {
            setProduct(found)
            setNotFound(false)
        } else {
            setProduct(null)
            setNotFound(true)
        }
    }

    const handleManualSearch = () => {
        if (manualCode.trim()) {
            lookupProduct(manualCode.trim())
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') handleManualSearch()
    }

    const startCamera = async () => {
        setScanning(true)
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { facingMode: 'environment' }
            })
            if (videoRef.current) {
                videoRef.current.srcObject = stream
                videoRef.current.play()
            }
        } catch {
            alert('لا يمكن الوصول إلى الكاميرا')
            setScanning(false)
        }
    }

    const stopCamera = () => {
        if (videoRef.current?.srcObject) {
            const tracks = (videoRef.current.srcObject as MediaStream).getTracks()
            tracks.forEach(t => t.stop())
        }
        setScanning(false)
    }

    const getCategoryName = (catId: string) => {
        const cat = categoriesDB.getById(catId)
        return cat?.name || ''
    }

    return (
        <div style={{
            minHeight: '100vh',
            background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
            fontFamily: 'Cairo, sans-serif',
            direction: 'rtl',
            padding: '20px',
        }}>
            {/* Header */}
            <div style={{
                textAlign: 'center',
                padding: '30px 20px 20px',
                color: 'white'
            }}>
                <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>🏪</div>
                <h1 style={{
                    fontSize: '1.8rem',
                    fontWeight: 800,
                    margin: '0 0 4px',
                    textShadow: '0 2px 10px rgba(0,0,0,0.2)'
                }}>مجمع الفيض التجاري</h1>
                <p style={{
                    fontSize: '0.95rem',
                    opacity: 0.9,
                    margin: 0
                }}>الاستعلام عن المنتجات</p>
            </div>

            {/* Search Box */}
            <div style={{
                maxWidth: 500,
                margin: '20px auto',
                background: 'rgba(255,255,255,0.95)',
                borderRadius: 20,
                padding: '24px',
                boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
                backdropFilter: 'blur(10px)'
            }}>
                <div style={{
                    display: 'flex',
                    gap: 10,
                    marginBottom: 16
                }}>
                    <input
                        type="text"
                        value={manualCode}
                        onChange={e => setManualCode(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="أدخل رقم الباركود..."
                        autoFocus
                        style={{
                            flex: 1,
                            padding: '14px 18px',
                            border: '2px solid #e2e8f0',
                            borderRadius: 12,
                            fontSize: '1.1rem',
                            fontFamily: 'Cairo, sans-serif',
                            direction: 'rtl',
                            outline: 'none',
                            transition: 'border-color 0.3s',
                        }}
                        onFocus={e => e.target.style.borderColor = '#667eea'}
                        onBlur={e => e.target.style.borderColor = '#e2e8f0'}
                    />
                    <button
                        onClick={handleManualSearch}
                        style={{
                            padding: '14px 24px',
                            background: 'linear-gradient(135deg, #667eea, #764ba2)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 12,
                            fontSize: '1.1rem',
                            cursor: 'pointer',
                            fontFamily: 'Cairo, sans-serif',
                            fontWeight: 700
                        }}>
                        🔍 بحث
                    </button>
                </div>

                <button
                    onClick={scanning ? stopCamera : startCamera}
                    style={{
                        width: '100%',
                        padding: '12px',
                        background: scanning ? '#ef4444' : 'linear-gradient(135deg, #10b981, #059669)',
                        color: 'white',
                        border: 'none',
                        borderRadius: 12,
                        fontSize: '1rem',
                        cursor: 'pointer',
                        fontFamily: 'Cairo, sans-serif',
                        fontWeight: 700,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 8
                    }}>
                    {scanning ? '⏹️ إيقاف الكاميرا' : '📷 مسح بالكاميرا'}
                </button>

                {scanning && (
                    <div style={{
                        marginTop: 16,
                        borderRadius: 12,
                        overflow: 'hidden',
                        border: '3px solid #667eea'
                    }}>
                        <video
                            ref={videoRef}
                            style={{ width: '100%', display: 'block' }}
                            playsInline
                        />
                        <p style={{
                            textAlign: 'center',
                            padding: 8,
                            margin: 0,
                            background: '#f8fafc',
                            fontSize: '0.85rem',
                            color: '#64748b'
                        }}>
                            وجّه الكاميرا نحو رمز QR أو أدخل الرقم يدوياً
                        </p>
                    </div>
                )}
            </div>

            {/* Product Details */}
            {product && (() => {
                const cur = product.currency || 'USD'
                const dual = formatDualPrice(product.sale_price, cur)
                const rate = getExchangeRate()
                return (
                    <div style={{
                        maxWidth: 500,
                        margin: '20px auto',
                        background: 'white',
                        borderRadius: 20,
                        overflow: 'hidden',
                        boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
                        animation: 'fadeIn 0.4s ease'
                    }}>
                        {/* Product Header */}
                        <div style={{
                            background: 'linear-gradient(135deg, #1a237e, #283593)',
                            padding: '24px',
                            color: 'white',
                            textAlign: 'center'
                        }}>
                            <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>📦</div>
                            <h2 style={{
                                fontSize: '1.5rem',
                                fontWeight: 800,
                                margin: '0 0 8px'
                            }}>{product.name}</h2>
                            <span style={{
                                background: 'rgba(255,255,255,0.2)',
                                padding: '4px 16px',
                                borderRadius: 20,
                                fontSize: '0.85rem'
                            }}>
                                {getCategoryName(product.category_id)}
                            </span>
                        </div>

                        {/* Price - Dual Currency */}
                        <div style={{
                            background: 'linear-gradient(135deg, #4caf50, #43a047)',
                            padding: '20px',
                            textAlign: 'center',
                            color: 'white'
                        }}>
                            <div style={{ fontSize: '0.9rem', opacity: 0.9, marginBottom: 4 }}>السعر</div>
                            <div style={{
                                fontSize: '2.2rem',
                                fontWeight: 900,
                                letterSpacing: 1
                            }}>
                                {dual.primary}
                            </div>
                            <div style={{
                                fontSize: '1.1rem',
                                opacity: 0.85,
                                marginTop: 4,
                                fontWeight: 600
                            }}>
                                {dual.secondary}
                            </div>
                            <div style={{
                                marginTop: 8,
                                fontSize: '0.7rem',
                                opacity: 0.6,
                                fontStyle: 'italic'
                            }}>
                                💱 سعر الصرف: $1 = {rate.toLocaleString()} د.ع
                            </div>
                        </div>

                        {/* Details */}
                        <div style={{ padding: '20px' }}>
                            {product.description && (
                                <div style={{
                                    background: '#f8fafc',
                                    borderRadius: 12,
                                    padding: '16px',
                                    marginBottom: 16
                                }}>
                                    <div style={{
                                        fontSize: '0.85rem',
                                        color: '#64748b',
                                        marginBottom: 8,
                                        fontWeight: 700
                                    }}>📋 المواصفات</div>
                                    <p style={{
                                        margin: 0,
                                        fontSize: '0.95rem',
                                        lineHeight: 1.8,
                                        color: '#334155'
                                    }}>{product.description}</p>
                                </div>
                            )}

                            <div style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: 12
                            }}>
                                <div style={{
                                    background: '#f0f9ff',
                                    borderRadius: 12,
                                    padding: '14px',
                                    textAlign: 'center'
                                }}>
                                    <div style={{ fontSize: '1.5rem' }}>📊</div>
                                    <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>التوفر</div>
                                    <div style={{
                                        fontSize: '1.1rem',
                                        fontWeight: 800,
                                        color: product.stock_quantity > 0 ? '#16a34a' : '#dc2626',
                                        marginTop: 4
                                    }}>
                                        {product.stock_quantity > 0 ? '✅ متوفر' : '❌ غير متوفر'}
                                    </div>
                                </div>

                                {product.warranty_period && (
                                    <div style={{
                                        background: '#fef3c7',
                                        borderRadius: 12,
                                        padding: '14px',
                                        textAlign: 'center'
                                    }}>
                                        <div style={{ fontSize: '1.5rem' }}>🛡️</div>
                                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 4 }}>الضمان</div>
                                        <div style={{
                                            fontSize: '1.1rem',
                                            fontWeight: 800,
                                            color: '#92400e',
                                            marginTop: 4
                                        }}>
                                            {product.warranty_period}
                                        </div>
                                    </div>
                                )}
                            </div>

                            {/* Currency badge */}
                            <div style={{
                                marginTop: 14,
                                display: 'flex',
                                justifyContent: 'center',
                                gap: 8
                            }}>
                                <span style={{
                                    background: cur === 'USD' ? '#ecfdf5' : '#eff6ff',
                                    color: cur === 'USD' ? '#065f46' : '#1e40af',
                                    padding: '4px 14px',
                                    borderRadius: 20,
                                    fontSize: '0.8rem',
                                    fontWeight: 700
                                }}>
                                    {cur === 'USD' ? '💵 السعر بالدولار' : '🏦 السعر بالدينار'}
                                </span>
                            </div>

                            <div style={{
                                marginTop: 12,
                                padding: '12px',
                                background: '#f1f5f9',
                                borderRadius: 10,
                                textAlign: 'center',
                                fontSize: '0.8rem',
                                color: '#94a3b8'
                            }}>
                                رمز المنتج: {product.barcode}
                            </div>
                        </div>
                    </div>
                )
            })()}

            {/* Not Found */}
            {notFound && (
                <div style={{
                    maxWidth: 500,
                    margin: '20px auto',
                    background: 'white',
                    borderRadius: 20,
                    padding: '40px 30px',
                    textAlign: 'center',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
                    animation: 'fadeIn 0.4s ease'
                }}>
                    <div style={{ fontSize: '3rem', marginBottom: 12 }}>🔍</div>
                    <h3 style={{
                        fontSize: '1.3rem',
                        color: '#1e293b',
                        marginBottom: 8
                    }}>المنتج غير موجود</h3>
                    <p style={{
                        color: '#94a3b8',
                        fontSize: '0.95rem',
                        margin: 0
                    }}>تأكد من رقم الباركود وحاول مرة أخرى</p>
                </div>
            )}

            {/* Footer */}
            <div style={{
                textAlign: 'center',
                padding: '30px 20px',
                color: 'rgba(255,255,255,0.7)',
                fontSize: '0.8rem'
            }}>
                © 2025 مجمع الفيض التجاري
            </div>

            <style>{`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
            `}</style>
        </div>
    )
}
