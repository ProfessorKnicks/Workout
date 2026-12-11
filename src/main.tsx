import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './style.css'
import './cloud.css'
import './auth.css'
import './todo.css'
import './todayFood.css'
import './profile.css'

if ('serviceWorker' in navigator) window.addEventListener('load', async () => {
  try {
    const registration = await navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`)
    if (navigator.serviceWorker.controller) {
      navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true })
    }
    await registration.update()
  } catch {
    // Keep the app usable if offline or service workers are unavailable.
  }
})

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><App /></React.StrictMode>)
