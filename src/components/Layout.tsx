import { useState } from 'react'
import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { productsDB } from '../data/db'
import { getExchangeRate, setExchangeRate as saveExchangeRate } from '../data/currency'
import { logout, getSession } from '../data/auth'

const navItems = [
    { path: '/', label: 'لوحة التحكم', icon: '📊' },
    { path: '/pos', label: 'نقطة البيع', icon: '🛒' },
    { path: '/inventory', label: 'المخزن', icon: '📦' },
    { path: '/suppliers', label: 'الموردين', icon: '🏭' },
    { path: '/purchases', label: 'المشتريات', icon: '📋' },
    { path: '/reports', label: 'التقارير', icon: '📈' },
]

const pageTitles: Record<string, string> = {
    '/': 'لوحة التحكم',
    '/pos': 'نقطة البيع',
    '/inventory': 'إدارة المخزن',
    '/suppliers': 'إدارة الموردين',
    '/purchases': 'نظام المشتريات',
    '/reports': 'التقارير',
}

interface LayoutProps {
    onLogout?: () => void
}

export default function Layout({ onLogout }: LayoutProps) {
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [showRateModal, setShowRateModal] = useState(false)
    const [exchangeRate, setExchangeRateState] = useState(getExchangeRate())
    const [rateInput, setRateInput] = useState(String(getExchangeRate()))
    const location = useLocation()
    const lowStockCount = productsDB.getLowStock().length
    const session = getSession()

    const handleLogout = () => {
        logout()
        onLogout?.()
    }

    const pageTitle = pageTitles[location.pathname] || 'مجمع الفيض التجاري'

    const handleSaveRate = () => {
        const rate = Number(rateInput)
        if (rate > 0) {
            saveExchangeRate(rate)
            setExchangeRateState(rate)
            setShowRateModal(false)
        }
    }

    return (
        <div className="app-layout">
            {/* Sidebar Overlay (mobile) */}
            <div
                className={`sidebar-overlay ${sidebarOpen ? 'show' : ''}`}
                onClick={() => setSidebarOpen(false)}
            />

            {/* Sidebar */}
            <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
                <div className="sidebar-logo">
                    <span className="logo-icon">🏪</span>
                    <h1>مجمع الفيض التجاري</h1>
                    <p>نظام الإدارة المتكامل</p>
                </div>
                <nav className="sidebar-nav">
                    <div className="nav-section-title">القائمة الرئيسية</div>
                    {navItems.map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/'}
                            className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                            onClick={() => setSidebarOpen(false)}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            {item.label}
                            {item.path === '/inventory' && lowStockCount > 0 && (
                                <span className="nav-badge">{lowStockCount}</span>
                            )}
                        </NavLink>
                    ))}
                </nav>

                {/* Exchange Rate in Sidebar */}
                <div style={{
                    margin: '16px',
                    padding: '12px 14px',
                    background: 'rgba(255,255,255,0.08)',
                    borderRadius: 10,
                    cursor: 'pointer',
                    transition: 'background 0.2s'
                }} onClick={() => setShowRateModal(true)}>
                    <div style={{ fontSize: '0.7rem', color: 'rgba(255,255,255,0.5)', marginBottom: 4 }}>💱 سعر الدولار</div>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#4caf50' }}>
                        $1 = {exchangeRate.toLocaleString()} <span style={{ fontSize: '0.7rem', fontWeight: 400 }}>د.ع</span>
                    </div>
                    <div style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.4)', marginTop: 2 }}>اضغط للتعديل</div>
                </div>

                {/* User & Logout */}
                <div style={{
                    margin: '8px 16px 16px',
                    padding: '12px 14px',
                    background: 'rgba(255,255,255,0.06)',
                    borderRadius: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                }}>
                    <div>
                        <div style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.5)' }}>👤 المستخدم</div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'white' }}>{session?.username || 'admin'}</div>
                    </div>
                    <button
                        onClick={handleLogout}
                        title="تسجيل الخروج"
                        style={{
                            background: 'rgba(239,68,68,0.2)',
                            border: '1px solid rgba(239,68,68,0.3)',
                            color: '#fca5a5',
                            borderRadius: 8,
                            padding: '6px 10px',
                            cursor: 'pointer',
                            fontFamily: 'Cairo, sans-serif',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => {
                            (e.target as HTMLElement).style.background = 'rgba(239,68,68,0.4)'
                        }}
                        onMouseLeave={e => {
                            (e.target as HTMLElement).style.background = 'rgba(239,68,68,0.2)'
                        }}
                    >
                        🚪 خروج
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="main-content">
                {/* Header */}
                <header className="top-header">
                    <button className="menu-toggle" onClick={() => setSidebarOpen(!sidebarOpen)}>
                        ☰
                    </button>
                    <h2 className="header-title">{pageTitle}</h2>
                    <div className="header-actions">
                        {/* Exchange Rate Button */}
                        <button
                            className="header-btn"
                            title="سعر الصرف"
                            onClick={() => setShowRateModal(true)}
                            style={{ fontSize: '0.75rem', gap: 4, display: 'flex', alignItems: 'center' }}
                        >
                            💱 <span style={{ fontWeight: 700, color: '#4caf50' }}>{exchangeRate.toLocaleString()}</span>
                        </button>
                        <button className="header-btn" title="تنبيهات">
                            🔔
                            {lowStockCount > 0 && <span className="badge">{lowStockCount}</span>}
                        </button>
                        <button
                            className="header-btn"
                            title="تسجيل الخروج"
                            onClick={handleLogout}
                            style={{ color: '#ef4444' }}
                        >
                            🚪
                        </button>
                    </div>
                </header>

                {/* Page Content */}
                <div className="page-content">
                    <Outlet />
                </div>
            </main>

            {/* Mobile Bottom Navigation */}
            <nav className="mobile-nav">
                <div className="mobile-nav-items">
                    {navItems.slice(0, 5).map(item => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === '/'}
                            className={({ isActive }) => `mobile-nav-item ${isActive ? 'active' : ''}`}
                        >
                            <span className="nav-icon">{item.icon}</span>
                            {item.label}
                        </NavLink>
                    ))}
                </div>
            </nav>

            {/* Exchange Rate Modal */}
            {showRateModal && (
                <div className="modal-overlay" onClick={() => setShowRateModal(false)}>
                    <div className="modal" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
                        <div className="modal-header">
                            <h2>💱 تعديل سعر الصرف</h2>
                            <button className="modal-close" onClick={() => setShowRateModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div style={{
                                textAlign: 'center',
                                padding: '20px 0 10px'
                            }}>
                                <div style={{
                                    background: 'linear-gradient(135deg, #1a237e, #283593)',
                                    color: 'white',
                                    borderRadius: 16,
                                    padding: '24px',
                                    marginBottom: 20
                                }}>
                                    <div style={{ fontSize: '0.85rem', opacity: 0.7, marginBottom: 8 }}>السعر الحالي</div>
                                    <div style={{ fontSize: '2rem', fontWeight: 900 }}>
                                        $1 = {exchangeRate.toLocaleString()} <span style={{ fontSize: '0.9rem' }}>د.ع</span>
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label style={{ fontWeight: 700, fontSize: '0.95rem' }}>
                                        سعر الدولار الواحد بالدينار العراقي
                                    </label>
                                    <input
                                        className="form-control"
                                        type="number"
                                        value={rateInput}
                                        onChange={e => setRateInput(e.target.value)}
                                        onKeyDown={e => e.key === 'Enter' && handleSaveRate()}
                                        style={{
                                            fontSize: '1.5rem',
                                            textAlign: 'center',
                                            fontWeight: 800,
                                            padding: '14px',
                                            marginTop: 8
                                        }}
                                        min={1}
                                        step={1}
                                        autoFocus
                                    />
                                </div>

                                {/* Quick presets */}
                                <div style={{
                                    display: 'flex',
                                    gap: 8,
                                    justifyContent: 'center',
                                    marginTop: 12,
                                    flexWrap: 'wrap'
                                }}>
                                    {[1450, 1470, 1480, 1490, 1500, 1520].map(rate => (
                                        <button
                                            key={rate}
                                            onClick={() => setRateInput(String(rate))}
                                            style={{
                                                padding: '6px 14px',
                                                border: rateInput === String(rate) ? '2px solid #1a237e' : '1px solid #e2e8f0',
                                                borderRadius: 8,
                                                background: rateInput === String(rate) ? '#e8eaf6' : 'white',
                                                cursor: 'pointer',
                                                fontFamily: 'Cairo, sans-serif',
                                                fontWeight: 600,
                                                fontSize: '0.85rem',
                                                color: '#1a237e'
                                            }}
                                        >
                                            {rate.toLocaleString()}
                                        </button>
                                    ))}
                                </div>

                                <p style={{
                                    fontSize: '0.75rem',
                                    color: '#94a3b8',
                                    marginTop: 16,
                                    lineHeight: 1.6
                                }}>
                                    💡 يتم تحديث جميع الأسعار تلقائياً عند تغيير سعر الصرف
                                </p>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-primary" onClick={handleSaveRate}>
                                💾 حفظ السعر الجديد
                            </button>
                            <button className="btn btn-outline" onClick={() => setShowRateModal(false)}>إلغاء</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
