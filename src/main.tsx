import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { BubbleWindow } from './windows/BubbleWindow'
import { MainWindow } from './windows/MainWindow'

const isBubble = new URLSearchParams(window.location.search).get('window') === 'bubble'

const rootElement = document.getElementById('root')
if (!rootElement) throw new Error('Root element not found')

createRoot(rootElement).render(
  <StrictMode>
    {isBubble ? <BubbleWindow /> : <MainWindow />}
  </StrictMode>
)
