// src/App.jsx
import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import PuestoPage from './pages/PuestoPage.jsx'
import PanelPage from './pages/PanelPage.jsx'
import AdminPuestosPage from './pages/AdminPuestosPage.jsx'   // 👈 nuevo

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/puestos/:slug" element={<PuestoPage />} />
      <Route path="/panel/:slug" element={<PanelPage />} />
      <Route path="/admin/puestos" element={<AdminPuestosPage />} /> {/* 👈 nuevo */}
    </Routes>
  )
}

export default App