import { useEffect, useState } from 'react'
import { useRouter } from 'next/router'
import Head from 'next/head'
import { supabase } from '../lib/supabase'

const LOGO = (
  <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
    <path d="M22 4 C18 6 14 14 10 22" stroke="#2d5a3d" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M22 4 C20 8 16 10 14 14" stroke="#2d5a3d" strokeWidth="0.8" strokeLinecap="round" opacity="0.5"/>
    <circle cx="9" cy="23" r="1.5" fill="#2d5a3d"/>
  </svg>
)

export default function Success() {
  const router = useRouter()
  const [status, setStatus] = useState('loading')

  useEffect(() => {
    async function confirm() {
      const { session_id } = router.query
      if (!session_id) { setStatus('ready'); return }

      try {
        const { data: { session } } = await supabase.auth.getSession()
        if (!session?.access_token) { setStatus('ready'); return }

        const res = await fetch('/api/confirm-premium', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${session.access_token}` },
          body: JSON.stringify({ session_id })
        })
        const data = await res.json()
        console.log('Confirm result:', data)
        setStatus(data.premium ? 'confirmed' : 'ready')
      } catch (err) {
        console.log('Confirm error:', err)
        setStatus('ready')
      }
    }

    if (router.query.session_id) confirm()
    else if (router.isReady) setStatus('ready')
  }, [router.query, router.isReady])

  function goToApp() {
    // Force a full reload so loadProfile picks up the new premium status
    window.location.href = '/'
  }

  useEffect(() => {
    if (status === 'confirmed' || status === 'ready') {
      const timer = setTimeout(goToApp, 4000)
      return () => clearTimeout(timer)
    }
  }, [status])

  return (
    <>
      <Head><title>Welcome to Quill</title></Head>
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#faf9f7', fontFamily: 'DM Sans, sans-serif' }}>
        <div style={{ textAlign: 'center', padding: '40px 24px', maxWidth: 480 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 32 }}>
            {LOGO}<span style={{ fontFamily: 'Lora, serif', fontSize: 20, fontWeight: 500, color: '#1a1814' }}>Quill</span>
          </div>
          {status === 'loading' ? (
            <>
              <div style={{ fontSize: 14, color: '#9a9690', marginBottom: 16 }}>Confirming your subscription…</div>
            </>
          ) : (
            <>
              <div style={{ fontSize: 48, marginBottom: 24 }}>✓</div>
              <h1 style={{ fontFamily: 'Lora, serif', fontSize: 28, fontWeight: 500, color: '#1a1814', marginBottom: 12 }}>You're in.</h1>
              <p style={{ fontSize: 16, color: '#4a4740', lineHeight: 1.7, marginBottom: 32 }}>Your Quill account is active. Time to find your story.</p>
              <button onClick={goToApp} style={{ padding: '12px 28px', background: '#2d5a3d', color: 'white', border: 'none', borderRadius: 8, fontSize: 14, fontWeight: 500, cursor: 'pointer' }}>Start writing</button>
              <p style={{ fontSize: 12, color: '#9a9690', marginTop: 16 }}>Redirecting in a few seconds…</p>
            </>
          )}
        </div>
      </div>
    </>
  )
}