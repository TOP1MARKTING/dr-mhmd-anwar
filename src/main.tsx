import { render } from 'preact'
import { App } from './app'
import './style.css'

// مسح بيانات الأطفال القديمة من التخزين المحلي (قبل الربط بـ Firebase)
;['clinic_patients_v1', 'clinic_patients_v2', 'clinic_patients_v3', 'clinic_patients_v4'].forEach((k) => {
  try {
    localStorage.removeItem(k)
  } catch {
    /* ignore */
  }
})

render(<App />, document.getElementById('app')!)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* offline shell is optional */
    })
  })
}
