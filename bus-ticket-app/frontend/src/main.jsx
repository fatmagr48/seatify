import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles/seatify.css'
// Geçici: henüz yeni tasarıma geçmemiş sayfaların eski stilleri
import './styles/legacy.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
