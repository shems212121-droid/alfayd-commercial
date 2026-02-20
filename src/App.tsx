import { useState } from 'react'
import { Routes, Route } from 'react-router-dom'
import { isAuthenticated } from './data/auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import POS from './pages/POS'
import Inventory from './pages/Inventory'
import Suppliers from './pages/Suppliers'
import Purchases from './pages/Purchases'
import Reports from './pages/Reports'
import ProductLookup from './pages/ProductLookup'

function App() {
    const [authed, setAuthed] = useState(isAuthenticated())

    if (!authed) {
        return (
            <Routes>
                {/* Customer-facing product lookup always accessible */}
                <Route path="/product/:barcode" element={<ProductLookup />} />
                <Route path="/product" element={<ProductLookup />} />
                {/* Everything else → Login */}
                <Route path="*" element={<Login onLogin={() => setAuthed(true)} />} />
            </Routes>
        )
    }

    return (
        <Routes>
            {/* Customer-facing product lookup (no layout) */}
            <Route path="/product/:barcode" element={<ProductLookup />} />
            <Route path="/product" element={<ProductLookup />} />

            {/* Admin pages with layout */}
            <Route path="/" element={<Layout onLogout={() => setAuthed(false)} />}>
                <Route index element={<Dashboard />} />
                <Route path="pos" element={<POS />} />
                <Route path="inventory" element={<Inventory />} />
                <Route path="suppliers" element={<Suppliers />} />
                <Route path="purchases" element={<Purchases />} />
                <Route path="reports" element={<Reports />} />
            </Route>
        </Routes>
    )
}

export default App
