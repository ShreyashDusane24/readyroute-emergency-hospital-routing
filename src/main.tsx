import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { TrackingPage } from '@/components/TrackingPage'
import App from './App.tsx'
import './index.css'

const params = new URLSearchParams(window.location.search);
const shareToken = params.get('share');

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {shareToken ? <TrackingPage token={shareToken} /> : <App />}
  </StrictMode>,
)
