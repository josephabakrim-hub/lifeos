import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './styles/global.css'
import './styles/responsive.css'
import { VisibilityProvider } from './lib/visibility'
import AuthGate from './components/AuthGate'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthGate><VisibilityProvider><App /></VisibilityProvider></AuthGate>
  </React.StrictMode>
)
