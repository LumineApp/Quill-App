import { useState, useEffect, useRef } from 'react'
import { supabase } from '../lib/supabase'
import Head from 'next/head'

const LOGO = (
  <svg width="22" height="22" viewBox="0 0 28 28" fill="none">
    <path d="M22 4 C18 6 14 14 10 22" stroke="#2d5a3d" strokeWidth="1.8" strokeLinecap="round"/>
    <path d="M22 4 C20 8 16 10 14 14" stroke="#2d5a3d" strokeWidth="0.8" strokeLinecap="round" opacity="0.5"/>
    <circle cx="9" cy="23" r="1.5" fill="#2d5a3d"/>
  </svg>
)
const GOOGLE_ICON = (
  <svg width="18" height="18" viewBox="0 0 18 18">
    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.615z"/>
    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332C2.438 15.983 5.482 18 9 18z"/>
    <path fill="#FBBC05" d="M3.964 10.71c-.18-.54-.282-1.117-.282-1.71s.102-1.17.282-1.71V4.958H.957C.347 6.173 0 7.548 0 9s.348 2.827.957 4.042l3.007-2.332z"/>
    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0 5.482 0 2.438 2.017.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"/>
  </svg>
)

const v = {
  ink: '#1a1814', inkSoft: '#4a4740', inkMuted: '#9a9690',
  paper: '#faf9f7', paperWarm: '#f4f2ee', rule: '#e8e5e0',
  accent: '#2d5a3d', accentSoft: '#e8f0ea', accentBorder: '#c5d9c9'
}

// 4-tier grade config
const GRADE = {
  strong: { bg: '#d4edda', dot: '#2d7a4f', label: 'Strong', border: '#b8dcc3' },
  good:   { bg: '#e8f4fd', dot: '#2471a3', label: 'Good',   border: '#aed6f1' },
  weak:   { bg: '#fff3cd', dot: '#c9960a', label: 'Weak',   border: '#f0d080' },
  cut:    { bg: '#f8d7da', dot: '#c0392b', label: 'Cut',    border: '#f0b0b5' },
}

function parseStoryCard(text) {
  if (!text.includes('STORY_CARD_START')) return null
  const block = text.match(/STORY_CARD_START([\s\S]*?)STORY_CARD_END/)?.[1] || ''
  const get = (key) => block.match(new RegExp(`${key}:\\s*(.+)`))?.[1]?.trim() || ''
  return { theme: get('THEME'), framing: get('FRAMING'), openings: [get('OPENING_A'), get('OPENING_B'), get('OPENING_C')].filter(Boolean) }
}
function stripStoryCard(text) { return text.replace(/STORY_CARD_START[\s\S]*?STORY_CARD_END/, '').trim() }

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '4px 0' }}>
      {[0, 0.2, 0.4].map((d, i) => <div key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: v.inkMuted, animation: `blink 1.2s infinite ${d}s` }}/>)}
    </div>
  )
}

export default function Home() {
  const [view, setView] = useState('landing')
  const [user, setUser] = useState(null)
  const [step, setStep] = useState('discover')
  const [messages, setMessages] = useState([])
  const [cardRevealed, setCardRevealed] = useState(false) // true once story card shown
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [turns, setTurns] = useState(0)
  const [essayId, setEssayId] = useState(null)
  const [storyCard, setStoryCard] = useState(null)
  const [allSessions, setAllSessions] = useState([])
  const [draft, setDraft] = useState('')
  const [scanResults, setScanResults] = useState(null)
  const [scanning, setScanning] = useState(false)
  const [activeIssue, setActiveIssue] = useState(null)
  const [coachMessages, setCoachMessages] = useState([])
  const [coachInput, setCoachInput] = useState('')
  const [coachTyping, setCoachTyping] = useState(false)
  const [voiceSamples, setVoiceSamples] = useState([])
  const [fpStrength, setFpStrength] = useState(0)
  const [totalSessions, setTotalSessions] = useState(0)
  const [isPremium, setIsPremium] = useState(false)
  const [showPaywall, setShowPaywall] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMode, setAuthMode] = useState('signup')
  const [waitlistEmail, setWaitlistEmail] = useState('')
  const [waitlistStatus, setWaitlistStatus] = useState('idle')
  const [authError, setAuthError] = useState('')
  const [scanError, setScanError] = useState('')
  const [filterGrade, setFilterGrade] = useState('all') // all | cut | weak | good | strong
  const FREE_SESSION_LIMIT = 1
  const convRef = useRef(null)
  const coachConvRef = useRef(null)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) { setUser(session.user); setView('app'); loadEssays(); loadProfile(session.user.id) }
    })
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) { setUser(session.user); setView('app'); loadEssays(); loadProfile(session.user.id) }
      else { setUser(null); setView('landing') }
    })
  }, [])

  useEffect(() => { if (convRef.current) convRef.current.scrollTop = convRef.current.scrollHeight }, [messages, typing])
  useEffect(() => { if (coachConvRef.current) coachConvRef.current.scrollTop = coachConvRef.current.scrollHeight }, [coachMessages, coachTyping])

  function bootConv() {
    setMessages([{ role: 'ai', text: "Forget the essay for a second. Tell me about a memory, a person, or an experience that has stuck with you — something that keeps coming back no matter how much time has passed. It doesn't have to be big." }])
    setTurns(0); setStoryCard(null); setEssayId(null); setCardRevealed(false)
  }

  async function getAuthToken() {
    const { data: { session } } = await supabase.auth.getSession()
    return session?.access_token
  }

  async function saveEssay(msgs, t, card, draftText) {
    const token = await getAuthToken(); if (!token) return
    try {
      const body = { messages: msgs, turns: t }
      if (card !== undefined) body.story_card = card
      if (draftText !== undefined) body.draft = draftText
      if (essayId) body.id = essayId
      const res = await fetch('/api/essays', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(body) })
      const data = await res.json()
      if (data.essay && !essayId) setEssayId(data.essay.id)
    } catch {}
  }

  async function loadEssays() {
    let token = null
    for (let i = 0; i < 3; i++) { token = await getAuthToken(); if (token) break; await new Promise(r => setTimeout(r, 500)) }
    if (!token) { bootConv(); return }
    try {
      const res = await fetch('/api/essays', { headers: { 'Authorization': `Bearer ${token}` } })
      const data = await res.json()
      if (data.essays && data.essays.length > 0) {
        setAllSessions(data.essays)
        // Count sessions that have at least 1 user turn (actual brainstorms, not empty rows)
        const realSessions = data.essays.filter(e => (e.turns || 0) >= 1).length
        setTotalSessions(realSessions)
        const latest = data.essays[0]; setEssayId(latest.id)
        if (latest.story_card) { setStoryCard(latest.story_card); setCardRevealed(true) }
        if (latest.draft) setDraft(latest.draft)
        const msgs = latest.messages || []
        if (msgs.length > 0) { setMessages(msgs); setTurns(latest.turns || 0) } else bootConv()
      } else { setTotalSessions(0); bootConv() }
    } catch { bootConv() }
  }

  async function loadProfile(userId) {
    if (!userId) return
    try {
      const { data } = await supabase.from('profiles').select('plan').eq('user_id', userId).maybeSingle()
      setIsPremium(!!(data?.plan && data.plan !== 'free'))
    } catch {}
  }

  function startNewBrainstorm() {
    setEssayId(null); setStoryCard(null); setTurns(0); setCardRevealed(false); setStep('discover')
    setMessages([{ role: 'ai', text: "Forget the essay for a second. Tell me about a memory, a person, or an experience that has stuck with you — something that keeps coming back no matter how much time has passed. It doesn't have to be big." }])
  }

  function loadSession(session) {
    setEssayId(session.id)
    if (session.story_card) { setStoryCard(session.story_card); setCardRevealed(true) }
    if (session.draft) setDraft(session.draft)
    const msgs = session.messages || []
    if (msgs.length > 0) { setMessages(msgs); setTurns(session.turns || 0) }
    setCardRevealed(!!session.story_card)
    setStep('discover')
  }

  function clearBrainstorm() {
    // Clear everything and start a truly fresh session
    // essayId set to null so next message creates a NEW essay row
    setEssayId(null)
    setStoryCard(null)
    setCardRevealed(false)
    setTurns(0)
    setMessages([{ role: 'ai', text: "Forget the essay for a second. Tell me about a memory, a person, or an experience that has stuck with you — something that keeps coming back no matter how much time has passed. It doesn't have to be big." }])
  }

  function uploadSamples() {
    const fi = document.createElement('input')
    fi.type = 'file'; fi.accept = '.txt'; fi.multiple = true
    fi.onchange = async () => {
      if (!fi.files.length) return
      const texts = []
      for (const file of fi.files) { try { texts.push((await file.text()).slice(0, 800)) } catch {} }
      if (texts.length) { setVoiceSamples(prev => [...prev, ...texts]); setFpStrength(prev => Math.min(100, prev + texts.length * 30)) }
    }
    fi.click()
  }

  function getVoiceContext() {
    if (!voiceSamples.length) return null
    return voiceSamples.join('\n\n---\n\n').slice(0, 2000)
  }

  async function googleLogin() { await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } }) }

  async function emailLogin() {
    if (!email.trim() || !password.trim()) { return }
    if (authMode === 'signin') {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: password.trim() })
      if (error) { setAuthError(error.message); return }
      else { const { data } = await supabase.auth.getUser(); setView('app'); loadEssays(); loadProfile(data?.user?.id) }
    } else {
      const { error } = await supabase.auth.signUp({ email: email.trim(), password: password.trim() })
      if (error) { setAuthError(error.message); return }
      else { const { data } = await supabase.auth.getUser(); setView('app'); loadEssays(); loadProfile(data?.user?.id) }
    }
  }

  async function signOut() { await supabase.auth.signOut(); setView('landing'); setMessages([]); setStoryCard(null); setDraft(''); setAllSessions([]) }

  async function joinWaitlist() {
    if (!waitlistEmail.trim() || !waitlistEmail.includes('@')) return
    setWaitlistStatus('loading')
    try {
      const res = await fetch('/api/waitlist', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: waitlistEmail }) })
      const data = await res.json()
      setWaitlistStatus(data.success ? 'success' : 'error'); if (data.success) setWaitlistEmail('')
    } catch { setWaitlistStatus('error') }
  }

  async function startCheckout() {
    const token = await getAuthToken(); if (!token) return
    try {
      const res = await fetch('/api/stripe-checkout', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify({ plan: 'basic' }) })
      const data = await res.json()
      if (data.url) window.location.href = data.url; else console.error('Checkout error:', data.error)
    } catch (err) { console.error('Checkout error:', err.message) }
  }

  async function send() {
    if (!input.trim()) return
    const text = input.trim()
    const newMessages = [...messages, { role: 'user', text }]
    setMessages(newMessages); setInput(''); setTyping(true)
    const newTurns = turns + 1; setTurns(newTurns)
    if (newTurns === 1) {
      // Paywall only applies to Discover/brainstorm — write and coach are always free
      if (step === 'discover') {
        if (!isPremium && totalSessions >= FREE_SESSION_LIMIT) {
          setTyping(false); setMessages(messages); setInput(text); setTurns(0); setShowPaywall(true); return
        }
        setEssayId(null)
        setTotalSessions(prev => prev + 1)
      }
    }
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: newMessages.map(m => ({ role: m.role, text: m.text })), mode: 'brainstorm', voiceContext: getVoiceContext() }) })
      const data = await res.json(); setTyping(false)
      if (data.text) {
        const card = parseStoryCard(data.text)
        const updatedMsgs = [...newMessages, { role: 'ai', text: data.text }]
        setMessages(updatedMsgs)
        if (card) { setStoryCard(card); setCardRevealed(true); saveEssay(updatedMsgs, newTurns, card) }
        else saveEssay(updatedMsgs, newTurns)
      }
    } catch (err) { setTyping(false); setMessages(prev => [...prev, { role: 'ai', text: `Error: ${err.message}` }]) }
  }

  async function scanDraft() {
    if (!draft.trim()) return
    setScanning(true); setScanResults(null); setActiveIssue(null); setCoachMessages([])
    try {
      const res = await fetch('/api/scan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ draft, voiceContext: getVoiceContext() }) })
      const data = await res.json(); setScanResults(data)
    } catch (err) { setScanError(err.message) }
    setScanning(false)
  }

  function selectIssue(issue) {
    setActiveIssue(issue)
    // Don't echo the sentence back — just give context and the first coaching question
    const opening = `Grade: ${GRADE[issue.grade]?.label}. ${issue.reason}${issue.suggestion ? ' Direction: ' + issue.suggestion : ''}`
    setCoachMessages([{ role: 'ai', text: opening }])
  }

  async function sendCoach() {
    if (!coachInput.trim()) return
    const text = coachInput.trim()
    const newMsgs = [...coachMessages, { role: 'user', text }]
    setCoachMessages(newMsgs); setCoachInput(''); setCoachTyping(true)
    try {
      const res = await fetch('/api/chat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages: newMsgs.map(m => ({ role: m.role, text: m.text })), mode: 'coach_issue', voiceContext: getVoiceContext() }) })
      const data = await res.json(); setCoachTyping(false)
      if (data.text) setCoachMessages(prev => [...prev, { role: 'ai', text: data.text }])
    } catch { setCoachTyping(false) }
  }

  function saveDraft(text) { setDraft(text); if (essayId) saveEssay(messages, turns, storyCard, text) }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student'
  const STEPS = [{ id: 'discover', label: 'Discover' }, { id: 'write', label: 'Write' }, { id: 'coach', label: 'Coach' }]

  const filteredIssues = scanResults?.issues?.filter(i => filterGrade === 'all' || i.grade === filterGrade) || []

  // ══ LANDING ══
  if (view === 'landing') return (
    <>
      <Head><title>Quill — Find your story</title></Head>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: v.paper, fontFamily: 'DM Sans, sans-serif' }}>
        <nav style={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '0 48px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(250,249,247,0.92)', backdropFilter: 'blur(12px)', borderBottom: `1px solid ${v.rule}` }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>{LOGO}<span style={{ fontFamily: 'Lora, serif', fontSize: 18, fontWeight: 500 }}>Quill</span></div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => { setAuthMode('signin'); setAuthError(''); setView('login') }} style={{ fontSize: 13, color: v.inkSoft, background: 'none', border: 'none', padding: '7px 14px', borderRadius: 7, cursor: 'pointer' }}>Sign in</button>
            <button onClick={() => { setAuthMode('signup'); setAuthError(''); setView('login') }} style={{ fontSize: 13, fontWeight: 500, color: 'white', background: v.accent, border: 'none', padding: '8px 18px', borderRadius: 7, cursor: 'pointer' }}>Get started — it's free</button>
          </div>
        </nav>
        <section style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', textAlign: 'center', padding: '120px 24px 80px' }}>
          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: v.accent, marginBottom: 28, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'block', width: 28, height: 1, background: v.accentBorder }}/>College essay coaching, reimagined<span style={{ display: 'block', width: 28, height: 1, background: v.accentBorder }}/>
          </div>
          <h1 style={{ fontFamily: 'Lora, serif', fontSize: 'clamp(48px,8vw,80px)', fontWeight: 500, lineHeight: 1.1, color: v.ink, letterSpacing: -1, marginBottom: 12 }}>Find your<br/><em style={{ fontStyle: 'italic', color: v.accent }}>story.</em></h1>
          <p style={{ fontSize: 16, fontWeight: 300, color: v.inkMuted, maxWidth: 420, lineHeight: 1.7, margin: '20px auto 44px' }}>Not an essay generator. A coach that asks the right questions until something real surfaces — then helps you put it on the page in your voice.</p>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
            <button onClick={googleLogin} style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 500, color: v.ink, background: 'white', border: `1px solid ${v.rule}`, padding: '11px 24px', borderRadius: 8, cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', width: 260, justifyContent: 'center' }}>{GOOGLE_ICON} Continue with Google</button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: 260 }}><span style={{ flex: 1, height: 1, background: v.rule }}/><span style={{ fontSize: 12, color: v.inkMuted }}>or</span><span style={{ flex: 1, height: 1, background: v.rule }}/></div>
            <button onClick={() => { setAuthMode('signup'); setAuthError(''); setView('login') }} style={{ fontSize: 13, color: v.accent, background: v.accentSoft, border: `1px solid ${v.accentBorder}`, padding: '10px 24px', borderRadius: 8, cursor: 'pointer', width: 260 }}>Sign up with email</button>
            <p style={{ fontSize: 11, color: v.inkMuted, marginTop: 4 }}>Free to start — no credit card required</p>
          </div>
          {waitlistStatus === 'success' ? (
            <div style={{ marginTop: 32, padding: '16px 24px', background: v.accentSoft, border: `1px solid ${v.accentBorder}`, borderRadius: 10, maxWidth: 380 }}>
              <p style={{ fontSize: 14, color: v.accent }}>You're on the list. Check your inbox.</p>
            </div>
          ) : (
            <div style={{ marginTop: 32, maxWidth: 380, width: '100%' }}>
              <p style={{ fontSize: 13, color: v.inkMuted, marginBottom: 10, textAlign: 'center' }}>Not ready? Join the waitlist.</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input type="email" placeholder="your@email.com" value={waitlistEmail} onChange={e => setWaitlistEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && joinWaitlist()} style={{ flex: 1, padding: '10px 14px', background: v.paper, border: `1px solid ${v.rule}`, borderRadius: 8, fontSize: 14, color: v.ink, outline: 'none', fontFamily: 'DM Sans, sans-serif' }}/>
                <button onClick={joinWaitlist} style={{ padding: '10px 18px', background: v.ink, color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer' }}>{waitlistStatus === 'loading' ? 'Joining…' : 'Join waitlist'}</button>
              </div>
            </div>
          )}
        </section>
        <div style={{ borderTop: `1px solid ${v.rule}`, padding: 48, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 48, flexWrap: 'wrap' }}>
          {[["1","Free session to try"],['$10','Per month'],['5','Steps to a real essay'],['0','Generic essays']].map(([n, l], i) => (
            <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 48 }}>
              {i > 0 && <div style={{ width: 1, height: 40, background: v.rule }}/>}
              <div style={{ textAlign: 'center' }}>
                <span style={{ fontFamily: 'Lora, serif', fontSize: 28, fontWeight: 500, color: v.ink, display: 'block' }}>{n}</span>
                <span style={{ fontSize: 12, color: v.inkMuted, marginTop: 2, display: 'block' }}>{l}</span>
              </div>
            </div>
          ))}
        </div>
        <footer style={{ padding: '28px 48px', borderTop: `1px solid ${v.rule}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>{LOGO}<span style={{ fontFamily: 'Lora, serif', fontSize: 14, fontWeight: 500, color: v.inkMuted }}>Quill</span></div>
          <p style={{ fontSize: 12, color: v.inkMuted }}>Built for students. Obsessed with authenticity.</p>
        </footer>
      </div>
    </>
  )

  // ══ LOGIN ══
  if (view === 'login') return (
    <>
      <Head><title>Quill — Sign in</title></Head>
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: v.paperWarm, fontFamily: 'DM Sans, sans-serif' }}>
        <div style={{ background: v.paper, borderRadius: 16, border: `1px solid ${v.rule}`, padding: '40px 36px', width: '100%', maxWidth: 380 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>{LOGO}<span style={{ fontFamily: 'Lora, serif', fontSize: 16, fontWeight: 500 }}>Quill</span></div>
          <div style={{ fontFamily: 'Lora, serif', fontSize: 22, fontWeight: 500, color: v.ink, marginBottom: 6 }}>{authMode === 'signin' ? 'Welcome back' : 'Find your story'}</div>
          <div style={{ fontSize: 13, color: v.inkMuted, marginBottom: 28 }}>{authMode === 'signin' ? 'Sign in to continue.' : 'Create a free account to start.'}</div>
          <button onClick={googleLogin} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, width: '100%', fontSize: 14, fontWeight: 500, color: v.ink, background: 'white', border: `1px solid ${v.rule}`, borderRadius: 8, padding: 12, cursor: 'pointer', marginBottom: 16 }}>{GOOGLE_ICON} Continue with Google</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}><span style={{ flex: 1, height: 1, background: v.rule }}/><span style={{ fontSize: 12, color: v.inkMuted, whiteSpace: 'nowrap' }}>or with email</span><span style={{ flex: 1, height: 1, background: v.rule }}/></div>
          <input style={{ width: '100%', padding: '11px 14px', background: v.paper, border: `1px solid ${v.rule}`, borderRadius: 8, fontSize: 14, fontWeight: 300, color: v.ink, outline: 'none', marginBottom: 10, display: 'block', fontFamily: 'DM Sans, sans-serif' }} type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && emailLogin()}/>
          <input style={{ width: '100%', padding: '11px 14px', background: v.paper, border: `1px solid ${v.rule}`, borderRadius: 8, fontSize: 14, fontWeight: 300, color: v.ink, outline: 'none', marginBottom: 10, display: 'block', fontFamily: 'DM Sans, sans-serif' }} type="password" placeholder={authMode === 'signin' ? 'Password' : 'Create a password'} value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && emailLogin()}/>
          {authError && <div style={{ fontSize: 12, color: '#c0392b', marginBottom: 10, padding: '8px 12px', background: '#fdf0f0', borderRadius: 6 }}>{authError}</div>}
          <button onClick={() => { setAuthError(''); emailLogin() }} style={{ width: '100%', padding: 11, fontSize: 14, fontWeight: 500, color: 'white', background: v.accent, border: 'none', borderRadius: 8, cursor: 'pointer', marginBottom: 16, fontFamily: 'DM Sans, sans-serif' }}>{authMode === 'signin' ? 'Sign in' : 'Create free account'}</button>
          <div style={{ fontSize: 12, color: v.inkMuted, textAlign: 'center' }}>
            {authMode === 'signin' ? <>No account? <span style={{ color: v.accent, cursor: 'pointer' }} onClick={() => { setAuthMode('signup'); setAuthError('') }}>Sign up</span></> : <>Have an account? <span style={{ color: v.accent, cursor: 'pointer' }} onClick={() => { setAuthMode('signin'); setAuthError('') }}>Sign in</span></>}
          </div>
          <div style={{ fontSize: 12, color: v.inkMuted, textAlign: 'center', marginTop: 8 }}><span style={{ color: v.accent, cursor: 'pointer' }} onClick={() => setView('landing')}>← Back</span></div>
        </div>
      </div>
    </>
  )

  // ══ APP ══
  return (
    <>
      <Head><title>Quill</title></Head>
      <div style={{ height: '100vh', display: 'grid', gridTemplateColumns: '220px 1fr', fontFamily: 'DM Sans, sans-serif' }}>

        {/* SIDEBAR */}
        <aside style={{ borderRight: `1px solid ${v.rule}`, padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 18, background: v.paperWarm, overflowY: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }} onClick={() => setView('landing')}>{LOGO}<span style={{ fontFamily: 'Lora, serif', fontSize: 17, fontWeight: 500 }}>Quill</span></div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'white', border: `1px solid ${v.rule}` }}>
            <div style={{ width: 26, height: 26, borderRadius: '50%', background: v.accent, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 500, color: 'white', flexShrink: 0 }}>{userName.charAt(0).toUpperCase()}</div>
            <span style={{ fontSize: 12, color: v.inkSoft, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{userName}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: v.inkMuted, padding: '0 8px', marginBottom: 2 }}>Steps</div>
            {STEPS.map(s => {
              const locked = !isPremium && s.id !== 'discover'
              return (
                <button key={s.id} onClick={() => { if (locked) { setShowPaywall(true) } else { setStep(s.id) } }} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 7, fontSize: 13, border: 'none', cursor: 'pointer', textAlign: 'left', width: '100%', background: step === s.id ? 'white' : 'none', color: locked ? v.inkMuted : step === s.id ? v.ink : v.inkSoft, fontWeight: step === s.id ? 500 : 300, boxShadow: step === s.id ? '0 1px 3px rgba(0,0,0,0.07)' : 'none', opacity: locked ? 0.6 : 1 }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: step === s.id ? v.accent : v.inkMuted, flexShrink: 0 }}/>
                  {s.label}
                  {locked && <span style={{ fontSize: 9, color: v.inkMuted, marginLeft: 'auto', letterSpacing: '0.05em' }}>🔒</span>}
                </button>
              )
            })}
          </div>

          {/* Saved story cards */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px', marginBottom: 2 }}>
              <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: v.inkMuted }}>Story cards</div>
              <button onClick={startNewBrainstorm} style={{ fontSize: 11, fontWeight: 500, color: v.accent, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>+ New</button>
            </div>
            {allSessions.filter(s => s.story_card).map((session, i) => (
              <button key={session.id} onClick={() => loadSession(session)} style={{ padding: '8px 10px', borderRadius: 7, fontSize: 12, border: `1px solid ${essayId === session.id ? v.accentBorder : v.rule}`, cursor: 'pointer', textAlign: 'left', width: '100%', background: essayId === session.id ? v.accentSoft : 'white', color: v.inkSoft, lineHeight: 1.4 }}>
                <div style={{ fontWeight: 500, color: v.ink, marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{session.story_card?.theme?.slice(0, 38) || `Session ${i + 1}`}</div>
                <div style={{ fontSize: 11, color: v.inkMuted }}>{new Date(session.created_at).toLocaleDateString()}</div>
              </button>
            ))}
            {allSessions.filter(s => s.story_card).length === 0 && (
              <div style={{ fontSize: 12, color: v.inkMuted, padding: '6px 10px', fontStyle: 'italic' }}>Complete a brainstorm to save a card</div>
            )}
          </div>

          {storyCard && (
            <div style={{ background: v.accentSoft, border: `1px solid ${v.accentBorder}`, borderRadius: 10, padding: 14 }}>
              <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: v.accent, marginBottom: 8 }}>Active story</div>
              <div style={{ fontSize: 12, fontWeight: 500, color: v.ink, lineHeight: 1.5, marginBottom: 6 }}>{storyCard.theme}</div>
              <div style={{ fontSize: 11, color: v.inkSoft, lineHeight: 1.5 }}>{storyCard.framing}</div>
            </div>
          )}

          <div style={{ background: v.accentSoft, border: `1px solid ${v.accentBorder}`, borderRadius: 10, padding: 12 }}>
            <p style={{ fontSize: 12, color: v.accent, lineHeight: 1.5, marginBottom: 6 }}>{fpStrength > 0 ? `Voice fingerprint — ${fpStrength}%` : 'Upload .txt samples so coaching sounds like you.'}</p>
            {fpStrength > 0 && <div style={{ background: 'white', borderRadius: 4, height: 4, overflow: 'hidden', marginBottom: 8 }}><div style={{ height: '100%', background: v.accent, borderRadius: 4, width: `${fpStrength}%`, transition: 'width 0.5s' }}/></div>}
            <button onClick={uploadSamples} style={{ fontSize: 11, fontWeight: 500, color: v.accent, background: 'white', border: `1px solid ${v.accentBorder}`, borderRadius: 6, padding: '5px 10px', cursor: 'pointer', width: '100%', fontFamily: 'DM Sans, sans-serif' }}>{fpStrength > 0 ? 'Add more samples' : 'Upload .txt files'}</button>
            {fpStrength > 0 && <div style={{ fontSize: 10, color: v.accent, marginTop: 6 }}>{voiceSamples.length} sample{voiceSamples.length !== 1 ? 's' : ''} loaded</div>}
          </div>

          <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 8 }}>
            {!isPremium && (
              <div style={{ fontSize: 12, color: v.inkMuted, padding: '8px 10px', background: v.paperWarm, borderRadius: 8, border: `1px solid ${v.rule}`, textAlign: 'center' }}>
                <span style={{ color: totalSessions >= FREE_SESSION_LIMIT ? '#c0392b' : v.accent, fontWeight: 500 }}>{Math.min(totalSessions, FREE_SESSION_LIMIT)}/{FREE_SESSION_LIMIT}</span> free session
                {totalSessions >= FREE_SESSION_LIMIT && <button onClick={startCheckout} style={{ display: 'block', width: '100%', marginTop: 8, padding: 6, fontSize: 11, fontWeight: 500, color: 'white', background: v.accent, border: 'none', borderRadius: 6, cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Upgrade — $10/mo</button>}
              </div>
            )}
            <button onClick={signOut} style={{ fontSize: 11, fontWeight: 500, color: v.inkMuted, background: 'none', border: `1px solid ${v.rule}`, borderRadius: 6, padding: '5px 10px', cursor: 'pointer', fontFamily: 'DM Sans, sans-serif' }}>Sign out</button>
          </div>
        </aside>

        {/* MAIN */}
        <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>

          {/* DISCOVER */}
          {step === 'discover' && (
            <>
              <div style={{ padding: '14px 28px', borderBottom: `1px solid ${v.rule}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                <div>
                  <div style={{ fontFamily: 'Lora, serif', fontSize: 15, fontWeight: 500 }}>Discover your story</div>
                  <div style={{ fontSize: 11, color: v.inkMuted }}>Step 1 — Socratic interview</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  {cardRevealed && (
                    <button onClick={clearBrainstorm} style={{ fontSize: 12, fontWeight: 500, color: v.inkSoft, background: 'none', border: `1px solid ${v.rule}`, borderRadius: 7, padding: '7px 14px', cursor: 'pointer' }}>Clear & try another angle</button>
                  )}
                  {storyCard && <button onClick={() => { if (!isPremium) { setShowPaywall(true) } else { setStep('write') } }} style={{ fontSize: 13, fontWeight: 500, color: 'white', background: isPremium ? v.accent : v.inkMuted, border: 'none', borderRadius: 8, padding: '8px 16px', cursor: 'pointer' }}>{isPremium ? 'Continue to Write →' : '🔒 Unlock to Write →'}</button>}
                </div>
              </div>
              <div ref={convRef} style={{ flex: 1, padding: 28, display: 'flex', flexDirection: 'column', gap: 24, overflowY: 'auto' }}>
                {messages.map((msg, i) => {
                  const card = msg.role === 'ai' ? parseStoryCard(msg.text) : null
                  const displayText = card ? stripStoryCard(msg.text) : msg.text
                  return (
                    <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 5, animation: 'fadeUp 0.35s ease both' }}>
                      <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: msg.role === 'ai' ? v.accent : v.inkMuted }}>{msg.role === 'ai' ? 'Quill' : userName}</div>
                      {displayText && <div style={{ fontFamily: msg.role === 'ai' ? 'Lora, serif' : 'DM Sans, sans-serif', fontSize: msg.role === 'ai' ? 16 : 15, fontWeight: 300, lineHeight: 1.8, color: msg.role === 'ai' ? v.ink : v.inkSoft, paddingLeft: msg.role === 'user' ? 14 : 0, borderLeft: msg.role === 'user' ? `2px solid ${v.rule}` : 'none' }}>{displayText}</div>}
                      {card && (
                        <div style={{ background: v.accentSoft, border: `1px solid ${v.accentBorder}`, borderRadius: 12, padding: '16px 18px', marginTop: 8 }}>
                          <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: v.accent, marginBottom: 10 }}>Your story card</div>
                          <div style={{ fontSize: 14, fontWeight: 500, color: v.ink, lineHeight: 1.5, marginBottom: 8 }}>{card.theme}</div>
                          <div style={{ fontSize: 13, color: v.inkSoft, lineHeight: 1.6, marginBottom: 12 }}>{card.framing}</div>
                          {card.openings?.length > 0 && (<>
                            <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: v.accent, marginBottom: 8 }}>Possible openings</div>
                            {card.openings.map((o, j) => <div key={j} style={{ fontSize: 13, color: v.inkSoft, lineHeight: 1.65, marginBottom: 10, paddingLeft: 12, borderLeft: `2px solid ${v.accentBorder}`, fontFamily: 'Lora, serif', fontStyle: 'italic' }}>{o}</div>)}
                          </>)}
                          <button onClick={() => { if (!isPremium) { setShowPaywall(true) } else { setStep('write') } }} style={{ marginTop: 8, fontSize: 13, fontWeight: 500, color: 'white', background: isPremium ? v.accent : v.inkMuted, border: 'none', borderRadius: 8, padding: '9px 16px', cursor: 'pointer' }}>{isPremium ? 'Use this story — start writing →' : '🔒 Unlock to continue — $10/mo'}</button>
                        </div>
                      )}
                    </div>
                  )
                })}
                {typing && <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}><div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: v.accent }}>Quill</div><TypingDots/></div>}
              </div>
              {!cardRevealed && (
                <div style={{ padding: '14px 28px 22px', borderTop: `1px solid ${v.rule}`, flexShrink: 0 }}>
                  <div style={{ position: 'relative' }}>
                    <textarea value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() } }} placeholder="Write anything — a memory, a feeling, a half-formed idea…" style={{ width: '100%', minHeight: 70, maxHeight: 160, padding: '12px 46px 12px 14px', background: v.paper, border: `1px solid ${v.rule}`, borderRadius: 10, fontSize: 14, fontWeight: 300, color: v.ink, lineHeight: 1.6, resize: 'none', outline: 'none', fontFamily: 'DM Sans, sans-serif' }}/>
                    <button onClick={send} disabled={!input.trim()} style={{ position: 'absolute', right: 10, bottom: 10, width: 30, height: 30, borderRadius: 7, background: v.accent, border: 'none', cursor: input.trim() ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: input.trim() ? 1 : 0.3 }}>
                      <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M1 7h12M8 3l5 4-5 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                    </button>
                  </div>
                  <div style={{ fontSize: 11, color: v.inkMuted, marginTop: 8 }}>Enter to send · Shift+Enter for new line</div>
                </div>
              )}
              {cardRevealed && (
                <div style={{ padding: '14px 28px', borderTop: `1px solid ${v.rule}`, flexShrink: 0, background: v.paperWarm }}>
                  <div style={{ fontSize: 13, color: v.inkSoft, lineHeight: 1.6 }}>Your story card has been saved. Use <strong style={{ fontWeight: 500, color: v.ink }}>"Clear & try another angle"</strong> to brainstorm a different story, or <strong style={{ fontWeight: 500, color: v.ink }}>"Continue to Write"</strong> to start drafting with this one.</div>
                </div>
              )}
            </>
          )}

          {/* WRITE */}
          {step === 'write' && (
            <>
              <div style={{ padding: '14px 28px', borderBottom: `1px solid ${v.rule}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                <div>
                  <div style={{ fontFamily: 'Lora, serif', fontSize: 15, fontWeight: 500 }}>Write your draft</div>
                  <div style={{ fontSize: 11, color: v.inkMuted }}>Step 2 — write in any editor, paste here when ready</div>
                </div>
                {draft.trim() && <button onClick={() => setStep('coach')} style={{ fontSize: 13, fontWeight: 500, color: 'white', background: v.accent, border: 'none', borderRadius: 8, padding: '8px 16px', cursor: 'pointer' }}>Coach this draft →</button>}
              </div>
              <div style={{ flex: 1, padding: 28, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ background: v.paperWarm, border: `1px solid ${v.rule}`, borderRadius: 10, padding: '14px 18px', fontSize: 13, color: v.inkSoft, lineHeight: 1.6 }}>
                  <strong style={{ fontWeight: 500, color: v.ink }}>How to use this step:</strong> Write in Google Docs, Word, or any editor with your story card in the sidebar. Paste your draft below when you're ready to coach it.
                </div>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 500, color: v.inkMuted, marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Your draft</div>
                  <textarea value={draft} onChange={e => saveDraft(e.target.value)} placeholder="Paste your draft here…" style={{ width: '100%', minHeight: 400, padding: 16, background: v.paper, border: `1px solid ${v.rule}`, borderRadius: 10, fontSize: 15, fontWeight: 300, color: v.ink, lineHeight: 1.8, resize: 'vertical', outline: 'none', fontFamily: 'Lora, serif' }}/>
                  <div style={{ fontSize: 11, color: v.inkMuted, marginTop: 8 }}>{draft.trim().split(/\s+/).filter(Boolean).length} words</div>
                </div>
              </div>
            </>
          )}

          {/* COACH */}
          {step === 'coach' && (
            <>
              <div style={{ padding: '14px 28px', borderBottom: `1px solid ${v.rule}`, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
                <div>
                  <div style={{ fontFamily: 'Lora, serif', fontSize: 15, fontWeight: 500 }}>Coach your draft</div>
                  <div style={{ fontSize: 11, color: v.inkMuted }}>Step 3 — scan every sentence, then work through issues one by one</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                {scanError && <span style={{ fontSize: 12, color: '#c0392b' }}>{scanError}</span>}
                <button onClick={() => { setScanError(''); scanDraft() }} disabled={scanning || !draft.trim()} style={{ fontSize: 13, fontWeight: 500, color: 'white', background: scanning ? v.inkMuted : v.accent, border: 'none', borderRadius: 8, padding: '8px 16px', cursor: scanning || !draft.trim() ? 'default' : 'pointer' }}>{scanning ? 'Analysing essay…' : scanResults ? 'Re-scan' : 'Scan my draft'}</button>
              </div>
              </div>

              <div style={{ flex: 1, display: 'grid', gridTemplateColumns: '1fr 1fr', overflow: 'hidden' }}>

                {/* Left: scan results */}
                <div style={{ borderRight: `1px solid ${v.rule}`, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  {!scanResults ? (
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ padding: '12px 20px', borderBottom: `1px solid ${v.rule}`, fontSize: 11, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: v.inkMuted, flexShrink: 0 }}>Draft</div>
                      <textarea value={draft} onChange={e => saveDraft(e.target.value)} placeholder="Paste your draft, then click Scan…" style={{ flex: 1, padding: 20, background: v.paper, border: 'none', fontSize: 15, fontWeight: 300, color: v.ink, lineHeight: 1.8, resize: 'none', outline: 'none', fontFamily: 'Lora, serif' }}/>
                      <div style={{ padding: '8px 20px', borderTop: `1px solid ${v.rule}`, fontSize: 11, color: v.inkMuted, flexShrink: 0 }}>{draft.trim().split(/\s+/).filter(Boolean).length} words</div>
                    </div>
                  ) : (
                    <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                      {/* Summary */}
                      <div style={{ padding: '14px 20px', borderBottom: `1px solid ${v.rule}`, flexShrink: 0 }}>
                        {scanResults.purpose && (
                          <div style={{ fontSize: 11, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: v.accent, marginBottom: 4 }}>Quill read this essay as</div>
                        )}
                        {scanResults.purpose && (
                          <div style={{ fontSize: 13, color: v.ink, lineHeight: 1.6, marginBottom: 10, fontStyle: 'italic', borderLeft: `2px solid ${v.accentBorder}`, paddingLeft: 10 }}>{scanResults.purpose}</div>
                        )}
                        <div style={{ fontSize: 12, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: v.inkMuted, marginBottom: 4 }}>Overall</div>
                        <div style={{ fontSize: 13, color: v.inkSoft, lineHeight: 1.6, fontStyle: 'italic', marginBottom: 12 }}>{scanResults.overall}</div>
                        {/* Grade stats */}
                        {scanResults.stats && (
                          <div style={{ display: 'flex', gap: 6 }}>
                            {Object.entries(GRADE).map(([g, cfg]) => (
                              <button key={g} onClick={() => setFilterGrade(filterGrade === g ? 'all' : g)} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '4px 8px', borderRadius: 6, background: filterGrade === g ? cfg.bg : v.paperWarm, border: `1px solid ${filterGrade === g ? cfg.border : v.rule}`, cursor: 'pointer', fontSize: 11, fontWeight: 500, color: filterGrade === g ? cfg.dot : v.inkMuted }}>
                                <span style={{ width: 6, height: 6, borderRadius: '50%', background: cfg.dot }}/>
                                {cfg.label} {scanResults.stats[g] || 0}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      {/* Issue list */}
                      <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto' }}>
                        {filteredIssues.map((issue, i) => {
                          const cfg = GRADE[issue.grade] || GRADE.weak
                          const isActive = activeIssue === issue
                          return (
                            <button key={i} onClick={() => ['weak','cut'].includes(issue.grade) && selectIssue(issue)} style={{ padding: '11px 14px', background: isActive ? cfg.bg : v.paperWarm, border: `1px solid ${isActive ? cfg.border : v.rule}`, borderRadius: 9, cursor: ['weak','cut'].includes(issue.grade) ? 'pointer' : 'default', textAlign: 'left', transition: 'all 0.15s' }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                                <span style={{ width: 7, height: 7, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }}/>
                                <span style={{ fontSize: 10, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', color: cfg.dot }}>{cfg.label}</span>
                                {['weak','cut'].includes(issue.grade) && <span style={{ fontSize: 10, color: v.inkMuted, marginLeft: 'auto' }}>click to coach →</span>}
                              </div>
                              <div style={{ fontSize: 13, fontFamily: 'Lora, serif', fontStyle: 'italic', color: v.ink, lineHeight: 1.5, marginBottom: 4 }}>"{issue.sentence.length > 90 ? issue.sentence.slice(0, 90) + '…' : issue.sentence}"</div>
                              <div style={{ fontSize: 12, color: v.inkSoft, lineHeight: 1.5 }}>{issue.reason}</div>
                              {issue.suggestion && <div style={{ fontSize: 12, color: v.accent, lineHeight: 1.5, marginTop: 4, fontStyle: 'italic' }}>Direction: {issue.suggestion}</div>}
                            </button>
                          )
                        })}
                        {filteredIssues.length === 0 && filterGrade !== 'all' && (
                          <div style={{ fontSize: 13, color: v.inkMuted, padding: '20px', textAlign: 'center', fontStyle: 'italic' }}>No {GRADE[filterGrade]?.label.toLowerCase()} sentences found.</div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: coach thread */}
                <div style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
                  {!activeIssue ? (
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40, textAlign: 'center' }}>
                      <div>
                        <div style={{ fontFamily: 'Lora, serif', fontSize: 17, fontWeight: 500, color: v.ink, marginBottom: 10 }}>{scanResults ? 'Select a sentence to coach' : 'Scan your draft first'}</div>
                        <div style={{ fontSize: 13, color: v.inkMuted, lineHeight: 1.6, maxWidth: 260 }}>{scanResults ? 'Click any weak or cut sentence on the left to start coaching it.' : 'Paste your draft and click "Scan my draft" to grade every sentence.'}</div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div style={{ padding: '12px 16px', borderBottom: `1px solid ${v.rule}`, flexShrink: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                          <span style={{ width: 7, height: 7, borderRadius: '50%', background: GRADE[activeIssue.grade]?.dot, flexShrink: 0 }}/>
                          <span style={{ fontSize: 10, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.08em', color: GRADE[activeIssue.grade]?.dot }}>{GRADE[activeIssue.grade]?.label}</span>
                        </div>
                        <div style={{ fontSize: 12, fontFamily: 'Lora, serif', fontStyle: 'italic', color: v.inkSoft, lineHeight: 1.4 }}>"{activeIssue.sentence.slice(0, 70)}{activeIssue.sentence.length > 70 ? '…' : ''}"</div>
                      </div>
                      <div ref={coachConvRef} style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', gap: 18, overflowY: 'auto' }}>
                        {coachMessages.map((msg, i) => (
                          <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                            <div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: msg.role === 'ai' ? v.accent : v.inkMuted }}>{msg.role === 'ai' ? 'Quill' : userName}</div>
                            <div style={{ fontFamily: msg.role === 'ai' ? 'Lora, serif' : 'DM Sans, sans-serif', fontSize: 14, fontWeight: 300, lineHeight: 1.75, color: msg.role === 'ai' ? v.ink : v.inkSoft, paddingLeft: msg.role === 'user' ? 12 : 0, borderLeft: msg.role === 'user' ? `2px solid ${v.rule}` : 'none' }}>{msg.text}</div>
                          </div>
                        ))}
                        {coachTyping && <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}><div style={{ fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: v.accent }}>Quill</div><TypingDots/></div>}
                      </div>
                      <div style={{ padding: '10px 14px 16px', borderTop: `1px solid ${v.rule}`, flexShrink: 0 }}>
                        <div style={{ position: 'relative' }}>
                          <textarea value={coachInput} onChange={e => setCoachInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendCoach() } }} placeholder="Respond or ask for alternatives…" style={{ width: '100%', minHeight: 60, maxHeight: 120, padding: '10px 42px 10px 12px', background: v.paper, border: `1px solid ${v.rule}`, borderRadius: 10, fontSize: 13, fontWeight: 300, color: v.ink, lineHeight: 1.6, resize: 'none', outline: 'none', fontFamily: 'DM Sans, sans-serif' }}/>
                          <button onClick={sendCoach} disabled={!coachInput.trim()} style={{ position: 'absolute', right: 8, bottom: 8, width: 28, height: 28, borderRadius: 7, background: v.accent, border: 'none', cursor: coachInput.trim() ? 'pointer' : 'default', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: coachInput.trim() ? 1 : 0.3 }}>
                            <svg width="12" height="12" viewBox="0 0 14 14" fill="none"><path d="M1 7h12M8 3l5 4-5 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                          </button>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Paywall */}
      {showPaywall && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(26,24,20,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ background: v.paper, borderRadius: 16, border: `1px solid ${v.rule}`, padding: '40px 36px', maxWidth: 400, width: '100%', textAlign: 'center', fontFamily: 'DM Sans, sans-serif' }}>
            <div style={{ fontFamily: 'Lora, serif', fontSize: 22, fontWeight: 500, color: v.ink, marginBottom: 12 }}>You've used your free session</div>
            <p style={{ fontSize: 15, color: v.inkMuted, lineHeight: 1.6, marginBottom: 28 }}>Unlock unlimited access for $10/month.</p>
            <button onClick={() => { setShowPaywall(false); startCheckout() }} style={{ width: '100%', padding: 12, fontSize: 14, fontWeight: 500, color: 'white', background: v.accent, border: 'none', borderRadius: 8, cursor: 'pointer', marginBottom: 12 }}>Unlock Quill — $10/mo</button>
            <button onClick={() => setShowPaywall(false)} style={{ width: '100%', padding: 10, fontSize: 13, color: v.inkMuted, background: 'none', border: `1px solid ${v.rule}`, borderRadius: 8, cursor: 'pointer' }}>Maybe later</button>
          </div>
        </div>
      )}

      <style>{`@keyframes blink{0%,80%,100%{opacity:0.2}40%{opacity:1}} @keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}`}</style>
    </>
  )
}