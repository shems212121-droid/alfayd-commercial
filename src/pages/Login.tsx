import { useState } from 'react'
import { login } from '../data/auth'

interface Props {
    onLogin: () => void
}

export default function Login({ onLogin }: Props) {
    const [username, setUsername] = useState('')
    const [password, setPassword] = useState('')
    const [error, setError] = useState('')
    const [loading, setLoading] = useState(false)

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        setError('')
        setLoading(true)

        setTimeout(() => {
            if (login(username, password)) {
                onLogin()
            } else {
                setError('اسم المستخدم أو كلمة المرور غير صحيحة')
                setLoading(false)
            }
        }, 600) // small delay for UX
    }

    return (
        <div style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'linear-gradient(135deg, #0f1729 0%, #1a237e 50%, #283593 100%)',
            fontFamily: 'Cairo, sans-serif',
            direction: 'rtl',
            padding: 20,
        }}>
            {/* Animated background dots */}
            <div style={{
                position: 'fixed', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 0,
            }}>
                {[...Array(20)].map((_, i) => (
                    <div key={i} style={{
                        position: 'absolute',
                        width: 4 + (i % 5) * 3,
                        height: 4 + (i % 5) * 3,
                        borderRadius: '50%',
                        background: 'rgba(255,255,255,0.07)',
                        top: `${(i * 37) % 100}%`,
                        left: `${(i * 53) % 100}%`,
                        animation: `float ${6 + i % 4}s ease-in-out infinite alternate`,
                    }} />
                ))}
            </div>

            <div style={{
                width: '100%',
                maxWidth: 420,
                position: 'relative',
                zIndex: 1,
            }}>
                {/* Logo / Branding */}
                <div style={{
                    textAlign: 'center',
                    marginBottom: 30,
                    color: 'white',
                }}>
                    <div style={{
                        width: 80,
                        height: 80,
                        margin: '0 auto 16px',
                        background: 'linear-gradient(135deg, #1565c0, #42a5f5)',
                        borderRadius: 20,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '2.2rem',
                        boxShadow: '0 8px 32px rgba(21,101,192,0.4)',
                    }}>
                        🏪
                    </div>
                    <h1 style={{
                        fontSize: '1.8rem',
                        fontWeight: 800,
                        margin: '0 0 4px',
                        letterSpacing: '0.5px',
                    }}>مجمع الفيض التجاري</h1>
                    <p style={{
                        fontSize: '0.9rem',
                        opacity: 0.7,
                        margin: 0,
                    }}>نظام الإدارة المتكامل</p>
                </div>

                {/* Login Card */}
                <form onSubmit={handleSubmit} style={{
                    background: 'rgba(255,255,255,0.95)',
                    borderRadius: 20,
                    padding: '36px 32px',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
                    backdropFilter: 'blur(20px)',
                }}>
                    <h2 style={{
                        textAlign: 'center',
                        fontSize: '1.3rem',
                        fontWeight: 700,
                        color: '#1a237e',
                        margin: '0 0 28px',
                    }}>تسجيل الدخول</h2>

                    {/* Username */}
                    <div style={{ marginBottom: 18 }}>
                        <label style={{
                            display: 'block',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: '#475569',
                            marginBottom: 6,
                        }}>👤 اسم المستخدم</label>
                        <input
                            type="text"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            placeholder="أدخل اسم المستخدم"
                            required
                            autoFocus
                            style={{
                                width: '100%',
                                padding: '14px 16px',
                                border: '2px solid #e2e8f0',
                                borderRadius: 12,
                                fontSize: '1rem',
                                fontFamily: 'Cairo, sans-serif',
                                direction: 'rtl',
                                outline: 'none',
                                transition: 'border-color 0.3s, box-shadow 0.3s',
                                boxSizing: 'border-box',
                            }}
                            onFocus={e => {
                                e.target.style.borderColor = '#1565c0'
                                e.target.style.boxShadow = '0 0 0 3px rgba(21,101,192,0.1)'
                            }}
                            onBlur={e => {
                                e.target.style.borderColor = '#e2e8f0'
                                e.target.style.boxShadow = 'none'
                            }}
                        />
                    </div>

                    {/* Password */}
                    <div style={{ marginBottom: 24 }}>
                        <label style={{
                            display: 'block',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            color: '#475569',
                            marginBottom: 6,
                        }}>🔒 كلمة المرور</label>
                        <input
                            type="password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            placeholder="أدخل كلمة المرور"
                            required
                            style={{
                                width: '100%',
                                padding: '14px 16px',
                                border: '2px solid #e2e8f0',
                                borderRadius: 12,
                                fontSize: '1rem',
                                fontFamily: 'Cairo, sans-serif',
                                direction: 'rtl',
                                outline: 'none',
                                transition: 'border-color 0.3s, box-shadow 0.3s',
                                boxSizing: 'border-box',
                            }}
                            onFocus={e => {
                                e.target.style.borderColor = '#1565c0'
                                e.target.style.boxShadow = '0 0 0 3px rgba(21,101,192,0.1)'
                            }}
                            onBlur={e => {
                                e.target.style.borderColor = '#e2e8f0'
                                e.target.style.boxShadow = 'none'
                            }}
                        />
                    </div>

                    {/* Error */}
                    {error && (
                        <div style={{
                            background: '#fef2f2',
                            border: '1px solid #fecaca',
                            borderRadius: 10,
                            padding: '10px 14px',
                            marginBottom: 18,
                            color: '#dc2626',
                            fontSize: '0.85rem',
                            fontWeight: 600,
                            textAlign: 'center',
                            animation: 'shake 0.4s ease',
                        }}>
                            ⚠️ {error}
                        </div>
                    )}

                    {/* Submit */}
                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: '100%',
                            padding: '14px',
                            background: loading
                                ? '#94a3b8'
                                : 'linear-gradient(135deg, #1a237e, #1565c0)',
                            color: 'white',
                            border: 'none',
                            borderRadius: 12,
                            fontSize: '1.1rem',
                            fontWeight: 700,
                            fontFamily: 'Cairo, sans-serif',
                            cursor: loading ? 'wait' : 'pointer',
                            transition: 'transform 0.2s, box-shadow 0.2s',
                            boxShadow: '0 4px 15px rgba(26,35,126,0.3)',
                        }}
                        onMouseEnter={e => {
                            if (!loading) {
                                (e.target as HTMLElement).style.transform = 'translateY(-1px)'
                                    ; (e.target as HTMLElement).style.boxShadow = '0 6px 20px rgba(26,35,126,0.4)'
                            }
                        }}
                        onMouseLeave={e => {
                            (e.target as HTMLElement).style.transform = 'translateY(0)'
                                ; (e.target as HTMLElement).style.boxShadow = '0 4px 15px rgba(26,35,126,0.3)'
                        }}
                    >
                        {loading ? '⏳ جاري التحقق...' : '🔑 دخول'}
                    </button>
                </form>

                {/* Footer */}
                <p style={{
                    textAlign: 'center',
                    color: 'rgba(255,255,255,0.4)',
                    fontSize: '0.75rem',
                    marginTop: 24,
                }}>
                    © 2025 مجمع الفيض التجاري — نظام الإدارة المتكامل
                </p>
            </div>

            <style>{`
                @keyframes float {
                    from { transform: translateY(0) scale(1); opacity: 0.5; }
                    to   { transform: translateY(-30px) scale(1.3); opacity: 0.15; }
                }
                @keyframes shake {
                    0%, 100% { transform: translateX(0); }
                    25%      { transform: translateX(-6px); }
                    75%      { transform: translateX(6px); }
                }
            `}</style>
        </div>
    )
}
