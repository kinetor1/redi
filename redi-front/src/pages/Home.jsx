import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../App.css'
import { listarPuestos } from '../firebaseClient'

function Home() {
  const [busqueda, setBusqueda] = useState('')
  const [puestos, setPuestos] = useState([])
  const [resultados, setResultados] = useState([])
  const navigate = useNavigate()

  useEffect(() => {
    listarPuestos().then((data) => {
      setPuestos(data)
      setResultados(data) // opcional: mostrar todo al inicio
    })
  }, [])

  const handleBuscar = () => {
    const t = busqueda.toLowerCase().trim()
    if (!t) return setResultados(puestos)
    const filtrados = puestos.filter(p =>
      (p.nombre || '').toLowerCase().includes(t) ||
      (p.slug || '').toLowerCase().includes(t)
    )
    setResultados(filtrados)
  }

  return (
    <div className="container">
      <div className="card-shell">
        <h1>Redi.mx</h1>
        <p className="subtitle">Busca el local donde hiciste tu pedido</p>

        <input
          id="busquedaLocal"
          name="busquedaLocal"
          type="text"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Ej. yolis"
        />

        <button onClick={handleBuscar}>Buscar</button>

        <div className="results">
          {resultados.length === 0 ? (
            <p className="no-results">No encontramos locales con ese nombre.</p>
          ) : (
            resultados.map((r) => (
              <div
                key={r.slug}
                className="result-card clickable"
                onClick={() => navigate(`/puestos/${r.slug}`)}
              >
                <div className="result-title">{r.nombre}</div>
                <div className="result-sub">ID: {r.slug}</div>
                {r.descripcion && <div className="result-desc">{r.descripcion}</div>}
              </div>
            ))
          )}
        </div>

        <p className="footer">Toca un local para ver sus pedidos.</p>
      </div>
    </div>
  )
}

export default Home