import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource/source-serif-4/latin-600.css'
import '@fontsource/source-serif-4/latin-ext-600.css'
import './index.css'
import { App } from './App'
import { prepare } from './data/db'

const root = createRoot(document.getElementById('root')!)
prepare().then(
  () => root.render(<StrictMode><App /></StrictMode>),
  () => root.render(
    <main className="hero-page flex min-h-dvh flex-col justify-center gap-3 p-8"><h1 className="display text-4xl">Your records could not be opened</h1><p className="leading-relaxed">This browser is blocking storage, or the device is out of space. Open the app outside a private window, free some space, then reload.</p></main>,
  ),
)
