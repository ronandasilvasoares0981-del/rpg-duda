import React from 'react'
import ReactDOM from 'react-dom/client'
import AuthGate from './components/AuthGate'
import Root from './Root'
import Fundo from './components/Fundo'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Fundo />
    <AuthGate>
      <Root />
    </AuthGate>
  </React.StrictMode>,
)
