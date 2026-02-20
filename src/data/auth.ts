// Authentication module – credentials stored in code, session persisted in localStorage

const VALID_USERNAME = 'alaa'
const VALID_PASSWORD = 'alzughabi1'
const AUTH_KEY = 'alfayd_auth'

export interface AuthSession {
    username: string
    loginTime: string
}

export function login(username: string, password: string): boolean {
    if (username === VALID_USERNAME && password === VALID_PASSWORD) {
        const session: AuthSession = {
            username,
            loginTime: new Date().toISOString(),
        }
        localStorage.setItem(AUTH_KEY, JSON.stringify(session))
        return true
    }
    return false
}

export function logout(): void {
    localStorage.removeItem(AUTH_KEY)
}

export function getSession(): AuthSession | null {
    try {
        const raw = localStorage.getItem(AUTH_KEY)
        if (!raw) return null
        return JSON.parse(raw) as AuthSession
    } catch {
        return null
    }
}

export function isAuthenticated(): boolean {
    return getSession() !== null
}
