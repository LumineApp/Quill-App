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

// ── Styles object ──
const s = {
  // Layout
  landingWrap: { minHeight: '100vh', display: 'flex', flexDirection: 'column' },
  nav: { position: 'fixed', top: 0, left: 0, right: 0, zIndex: 100, padding: '0 48px', height: 64, display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(250,249,247,0.92)', backdropFilter: 'blur(12px)', borderBottom: '1px solid var(--rule)' },
  logoWrap: { display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer' },
  logoName: { fontFamily: 'Lora, serif', fontSize: 18, fontWeight: 500, color: 'var(--ink)' },
  navActions: { display: 'flex', alignItems: 'center', gap: 8 },
  btnGhost: { fontSize: 13, color: 'var(--ink-soft)', background: 'none', border: 'none', padding: '7px 14px', borderRadius: 7, cursor: 'pointer' },
  btnSolid: { fontSize: 13, fontWeight: 500, color: 'white', background: 'var(--accent)', border: 'none', padding: '8px 18px', borderRadius: 7, cursor: 'pointer' },

  // Hero
  hero: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', textAlign: 'center', padding: '120px 24px 80px' },
  heroEyebrow: { fontSize: 11, fontWeight: 500, letterSpacing: '0.12em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 10 },
  heroRule: { display: 'block', width: 28, height: 1, background: 'var(--accent-border)' },
  heroH1: { fontFamily: 'Lora, serif', fontSize: 'clamp(48px, 8vw, 80px)', fontWeight: 500, lineHeight: 1.1, color: 'var(--ink)', letterSpacing: -1, marginBottom: 12 },
  heroEm: { fontStyle: 'italic', color: 'var(--accent)' },
  heroSub: { fontSize: 16, fontWeight: 300, color: 'var(--ink-muted)', maxWidth: 420, lineHeight: 1.7, margin: '20px auto 44px' },
  heroActions: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 },
  btnGoogle: { display: 'flex', alignItems: 'center', gap: 10, fontSize: 14, fontWeight: 500, color: 'var(--ink)', background: 'white', border: '1px solid var(--rule)', padding: '11px 24px', borderRadius: 8, cursor: 'pointer', boxShadow: '0 1px 4px rgba(0,0,0,0.06)', width: 260, justifyContent: 'center' },
  btnEmail: { fontSize: 13, color: 'var(--accent)', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', padding: '10px 24px', borderRadius: 8, cursor: 'pointer', width: 260 },
  dividerRow: { display: 'flex', alignItems: 'center', gap: 12, width: 260 },
  dividerLine: { flex: 1, height: 1, background: 'var(--rule)' },
  heroFine: { fontSize: 11, color: 'var(--ink-muted)', marginTop: 4 },

  // Proof
  proof: { borderTop: '1px solid var(--rule)', padding: '48px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 48, flexWrap: 'wrap' },
  proofStat: { textAlign: 'center' },
  proofNum: { fontFamily: 'Lora, serif', fontSize: 28, fontWeight: 500, color: 'var(--ink)', display: 'block' },
  proofLabel: { fontSize: 12, color: 'var(--ink-muted)', marginTop: 2, display: 'block' },
  proofSep: { width: 1, height: 40, background: 'var(--rule)' },

  // Features
  features: { padding: '80px 48px', maxWidth: 900, margin: '0 auto' },
  featuresLabel: { fontSize: 11, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 40, textAlign: 'center' },
  featuresGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 32 },
  featureCard: { padding: '28px 24px', background: 'var(--paper-warm)', borderRadius: 12, border: '1px solid var(--rule)' },
  featureTitle: { fontFamily: 'Lora, serif', fontSize: 15, fontWeight: 500, color: 'var(--ink)', marginBottom: 8 },
  featureDesc: { fontSize: 13, color: 'var(--ink-muted)', lineHeight: 1.65 },

  // Essay strip
  essaysStrip: { padding: '60px 48px', borderTop: '1px solid var(--rule)', background: 'var(--paper-warm)' },
  essaysLabel: { fontSize: 11, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 8 },
  essaysHead: { fontFamily: 'Lora, serif', fontSize: 22, fontWeight: 500, color: 'var(--ink)', marginBottom: 28, maxWidth: 480, lineHeight: 1.4 },
  essayCards: { display: 'flex', gap: 16, overflowX: 'auto', paddingBottom: 8 },
  essayCard: { minWidth: 280, background: 'white', border: '1px solid var(--rule)', borderRadius: 12, padding: 20, flexShrink: 0 },
  essayCardTag: { fontSize: 10, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent)', marginBottom: 10 },
  essayCardText: { fontFamily: 'Lora, serif', fontSize: 13, lineHeight: 1.75, color: 'var(--ink-soft)' },

  // CTA + footer
  ctaSection: { padding: '100px 48px', textAlign: 'center', borderTop: '1px solid var(--rule)' },
  ctaH2: { fontFamily: 'Lora, serif', fontSize: 36, fontWeight: 500, color: 'var(--ink)', marginBottom: 16 },
  ctaSub: { fontSize: 15, color: 'var(--ink-muted)', marginBottom: 36 },
  footer: { padding: '28px 48px', borderTop: '1px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' },
  footerText: { fontSize: 12, color: 'var(--ink-muted)' },

  // Login overlay
  overlay: { position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(26,24,20,0.4)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  loginCard: { background: 'var(--paper)', borderRadius: 16, border: '1px solid var(--rule)', padding: '40px 36px', width: '100%', maxWidth: 380 },
  loginTitle: { fontFamily: 'Lora, serif', fontSize: 22, fontWeight: 500, color: 'var(--ink)', marginBottom: 6 },
  loginSub: { fontSize: 13, color: 'var(--ink-muted)', marginBottom: 28, lineHeight: 1.5 },
  loginInput: { width: '100%', padding: '11px 14px', background: 'var(--paper)', border: '1px solid var(--rule)', borderRadius: 8, fontSize: 14, fontWeight: 300, color: 'var(--ink)', outline: 'none', marginBottom: 10, display: 'block' },
  loginSubmit: { width: '100%', padding: 11, fontSize: 14, fontWeight: 500, color: 'white', background: 'var(--accent)', border: 'none', borderRadius: 8, cursor: 'pointer', marginBottom: 16 },
  loginFine: { fontSize: 12, color: 'var(--ink-muted)', textAlign: 'center', lineHeight: 1.5 },
  loginDivider: { display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 16px' },

  // App shell
  appShell: { height: '100vh', display: 'grid', gridTemplateColumns: '220px 1fr' },
  sidebar: { borderRight: '1px solid var(--rule)', padding: '24px 16px', display: 'flex', flexDirection: 'column', gap: 24, background: 'var(--paper-warm)', overflowY: 'auto' },
  sidebarLogo: { display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', cursor: 'pointer' },
  sidebarLogoText: { fontFamily: 'Lora, serif', fontSize: 17, fontWeight: 500, color: 'var(--ink)' },
  userRow: { display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 8, background: 'white', border: '1px solid var(--rule)' },
  userAvatar: { width: 26, height: 26, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 500, color: 'white', flexShrink: 0 },
  userName: { fontSize: 12, color: 'var(--ink-soft)' },
  sidebarSection: { display: 'flex', flexDirection: 'column', gap: 4 },
  sidebarLbl: { fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)', padding: '0 8px', marginBottom: 2 },
  navItem: { display: 'flex', alignItems: 'center', gap: 8, padding: '7px 10px', borderRadius: 7, fontSize: 13, color: 'var(--ink-soft)', border: 'none', background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer' },
  navItemActive: { background: 'white', color: 'var(--ink)', fontWeight: 500, boxShadow: '0 1px 3px rgba(0,0,0,0.07)' },
  navDot: { width: 6, height: 6, borderRadius: '50%', background: 'var(--ink-muted)', flexShrink: 0 },
  navDotActive: { background: 'var(--accent)' },
  sidebarFooter: { marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: 10 },
  fpCard: { background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 10, padding: 12 },
  fpCardText: { fontSize: 12, color: 'var(--accent)', lineHeight: 1.5, marginBottom: 8 },
  fpLabel: { fontSize: 11, color: 'var(--accent)', marginBottom: 6 },
  fpBarWrap: { background: 'white', borderRadius: 4, height: 4, overflow: 'hidden', marginBottom: 6 },
  fpBar: { height: '100%', background: 'var(--accent)', borderRadius: 4, transition: 'width 0.5s' },
  fpBtn: { fontSize: 11, fontWeight: 500, color: 'var(--accent)', background: 'white', border: '1px solid var(--accent-border)', borderRadius: 6, padding: '5px 10px', cursor: 'pointer', width: '100%' },

  // App main
  appMain: { display: 'grid', gridTemplateRows: 'auto 1fr auto', height: '100vh', overflow: 'hidden' },
  topbar: { padding: '14px 28px', borderBottom: '1px solid var(--rule)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 },
  topbarTitle: { fontFamily: 'Lora, serif', fontSize: 15, fontWeight: 500, color: 'var(--ink)' },
  topbarMeta: { fontSize: 11, color: 'var(--ink-muted)' },
  modeTabs: { display: 'flex', background: 'var(--paper-warm)', border: '1px solid var(--rule)', borderRadius: 8, padding: 3 },
  modeTab: { fontSize: 12, fontWeight: 500, padding: '5px 14px', borderRadius: 6, border: 'none', background: 'transparent', color: 'var(--ink-muted)', cursor: 'pointer' },
  modeTabActive: { background: 'var(--paper)', color: 'var(--ink)', boxShadow: '0 1px 3px rgba(0,0,0,0.08)' },

  // Conversation
  conv: { padding: 28, display: 'flex', flexDirection: 'column', gap: 24, overflowY: 'auto' },
  bubble: { display: 'flex', flexDirection: 'column', gap: 5 },
  bubbleLabel: { fontSize: 10, fontWeight: 500, letterSpacing: '0.1em', textTransform: 'uppercase', color: 'var(--ink-muted)' },
  bubbleLabelAi: { color: 'var(--accent)' },
  bubbleText: { fontFamily: 'Lora, serif', fontSize: 16, lineHeight: 1.8, color: 'var(--ink)' },
  bubbleTextUser: { fontFamily: 'DM Sans, sans-serif', fontSize: 15, fontWeight: 300, color: 'var(--ink-soft)', paddingLeft: 14, borderLeft: '2px solid var(--rule)' },

  // Ideas block
  ideasBlock: { background: 'var(--paper-warm)', border: '1px solid var(--rule)', borderRadius: 10, padding: '14px 18px', marginTop: 6 },
  ideasLbl: { fontSize: 10, fontWeight: 500, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-muted)', marginBottom: 10 },
  ideaItem: { fontSize: 14, lineHeight: 1.6, color: 'var(--ink-soft)', paddingLeft: 14, position: 'relative', cursor: 'pointer', listStyle: 'none', marginBottom: 8 },

  // Input area
  inputArea: { padding: '14px 28px 22px', borderTop: '1px solid var(--rule)', display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 },
  textareaWrap: { position: 'relative' },
  textarea: { width: '100%', minHeight: 70, maxHeight: 160, padding: '12px 46px 12px 14px', background: 'var(--paper)', border: '1px solid var(--rule)', borderRadius: 10, fontSize: 14, fontWeight: 300, color: 'var(--ink)', lineHeight: 1.6, resize: 'none', outline: 'none' },
  sendBtn: { position: 'absolute', right: 10, bottom: 10, width: 30, height: 30, borderRadius: 7, background: 'var(--accent)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { opacity: 0.3, cursor: 'default' },
  inputHint: { fontSize: 11, color: 'var(--ink-muted)' },

  // Score view
  scoreView: { padding: 28, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 16 },
  scoreTextarea: { width: '100%', minHeight: 180, padding: 14, background: 'var(--paper)', border: '1px solid var(--rule)', borderRadius: 10, fontFamily: 'Lora, serif', fontSize: 15, color: 'var(--ink)', lineHeight: 1.8, resize: 'vertical', outline: 'none' },
  scoreRunBtn: { fontSize: 13, fontWeight: 500, color: 'white', background: 'var(--accent)', border: 'none', borderRadius: 8, padding: '10px 20px', cursor: 'pointer', alignSelf: 'flex-start' },
  scoreBlock: { display: 'flex', flexDirection: 'column', gap: 12 },
  scoreRow: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  scorePill: { display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500, padding: '5px 12px', borderRadius: 20, color: 'var(--ink-soft)', background: 'var(--paper-warm)', border: '1px solid var(--rule)' },
  scoreFeedback: { fontSize: 13, color: 'var(--ink-soft)', lineHeight: 1.6, padding: '10px 12px', background: 'var(--paper-warm)', borderRadius: 8, borderLeft: '2px solid var(--rule)' },
  essayScored: { fontFamily: 'Lora, serif', fontSize: 15, lineHeight: 2 },
  scoreLegend: { display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' },
  legendItem: { display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'var(--ink-muted)' },
  legendSwatch: { width: 10, height: 10, borderRadius: 2 },

  // Nudge
  nudge: { background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 10, padding: '12px 14px', fontSize: 13, color: 'var(--accent)', lineHeight: 1.5 },
  nudgeBtn: { fontSize: 12, fontWeight: 500, color: 'var(--accent)', background: 'white', border: '1px solid var(--accent-border)', borderRadius: 6, padding: '4px 10px', cursor: 'pointer', marginLeft: 8 },
}

// ── Typing indicator ──
function TypingIndicator() {
  return (
    <div style={s.bubble}>
      <div style={{ ...s.bubbleLabel, ...s.bubbleLabelAi }}>Quill</div>
      <div style={{ display: 'flex', gap: 4, alignItems: 'center', padding: '4px 0' }}>
        {[0, 0.2, 0.4].map((delay, i) => (
          <div key={i} style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--ink-muted)', animation: `blink 1.2s infinite ${delay}s` }} />
        ))}
      </div>
      <style>{`@keyframes blink { 0%,80%,100%{opacity:0.2} 40%{opacity:1} } @keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }`}</style>
    </div>
  )
}

// ── Score dot ──
function ScoreDot({ n }) {
  const color = n >= 70 ? '#2d7a4f' : n >= 50 ? '#c9960a' : '#c0392b'
  return <span style={{ width: 7, height: 7, borderRadius: '50%', background: color, display: 'inline-block' }} />
}

export default function Home() {
  const [view, setView] = useState('landing') // landing | login | app
  const [waitlistEmail, setWaitlistEmail] = useState('')
const [waitlistStatus, setWaitlistStatus] = useState('idle')
const [authMode, setAuthMode] = useState('signup')
  const [user, setUser] = useState(null)
  const [mode, setMode] = useState('brainstorm')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [typing, setTyping] = useState(false)
  const [fpStrength, setFpStrength] = useState(0)
  const [scoreText, setScoreText] = useState('')
  const [scoreResult, setScoreResult] = useState(null)
  const [scoring, setScoring] = useState(false)
  const [showNudge, setShowNudge] = useState(false)
  const [coachSection, setCoachSection] = useState('opening')
  const [turns, setTurns] = useState(0)
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const convRef = useRef(null)
  const inputRef = useRef(null)

  // ── Check existing session on load ──
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) { setUser(session.user); setView('app'); bootConv() }
    })
    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) { setUser(session.user); setView('app'); bootConv() }
      else { setUser(null); setView('landing') }
    })
  }, [])

  useEffect(() => {
    if (convRef.current) convRef.current.scrollTop = convRef.current.scrollHeight
  }, [messages, typing])

  function bootConv() {
    setMessages([{ role: 'ai', text: "Forget the essay for a second. Tell me about a memory, a person, or an experience that has stuck with you — something that keeps coming back no matter how much time has passed. It doesn't have to be big." }])
    setTurns(0)
    setShowNudge(false)
  }

  // ── Auth ──
  async function googleLogin() {
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin }
    })
  }

  async function emailLogin() {
    if (!email.trim() || !password.trim()) { alert("Please enter your email and password."); return }
    const { error } = await supabase.auth.signUp({ email: email.trim(), password: password.trim() })
    if (error) { alert(error.message) } else { setView("app"); bootConv() }
  }

  async function joinWaitlist() {
    if (!waitlistEmail.trim() || !waitlistEmail.includes('@')) return
    setWaitlistStatus('loading')
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: waitlistEmail })
      })
      const data = await res.json()
      if (data.success) {
        setWaitlistStatus('success')
        setWaitlistEmail('')
      } else {
        setWaitlistStatus('error')
      }
    } catch {
      setWaitlistStatus('error')
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    setView('landing')
    setMessages([])
  }

  // ── Chat ──
  async function send() {
    if (!input.trim()) return
    const text = input.trim()
    const newMessages = [...messages, { role: 'user', text }]
    setMessages(newMessages)
    setInput('')
    setTyping(true)
    const newTurns = turns + 1
    setTurns(newTurns)

    if (newTurns === 4 && fpStrength === 0) {
      setTimeout(() => setShowNudge(true), 500)
    }

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: newMessages.map(m => ({ role: m.role, text: m.text })), mode: mode === 'coach' ? `coach_${coachSection}` : mode })
      })
      const data = await res.json()
      setTyping(false)
      if (data.text) {
        setMessages(prev => [...prev, { role: 'ai', text: data.text }])
      } else {
        setMessages(prev => [...prev, { role: 'ai', text: `Error: ${data.error}` }])
      }
    } catch (err) {
      setTyping(false)
      setMessages(prev => [...prev, { role: 'ai', text: `Connection error: ${err.message}` }])
    }
  }


  async function requestAlternatives() {
    setTyping(true)
    const requestMsg = { role: "user", text: "Can you show me some concrete alternative versions of the weakest sentence?" }
    const newMessages = [...messages, requestMsg]
    setMessages(newMessages)
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: newMessages.map(m => ({ role: m.role, text: m.text })), mode: `alternatives_${coachSection}` })
      })
      const data = await res.json()
      setTyping(false)
      if (data.text) {
        setMessages(prev => [...prev, { role: "ai", text: data.text }])
      } else {
        setMessages(prev => [...prev, { role: "ai", text: "Error: " + data.error }])
      }
    } catch (err) {
      setTyping(false)
      setMessages(prev => [...prev, { role: "ai", text: "Connection error: " + err.message }])
    }
  }

  async function runScore() {
    if (!scoreText.trim()) return
    setScoring(true)
    setScoreResult(null)
    try {
      const res = await fetch('/api/score', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: scoreText })
      })
      const data = await res.json()
      setScoreResult(data)
    } catch (err) {
      setScoreResult({ error: err.message })
    }
    setScoring(false)
  }

  function switchMode(m) {
    setMode(m)
    if (m === 'brainstorm') {
      bootConv()
    } else if (m === 'coach') {
      setCoachSection('opening')
      setMessages([{ role: 'ai', text: "Paste your opening paragraph and I'll tell you exactly what's working and what needs to change — judged specifically on what a great opening has to do." }])
    }
  }

  function switchCoachSection(section) {
    setCoachSection(section)
    setMessages([])
    const openings = {
      opening: "Paste your opening paragraph. I'll judge it on the one thing it has to do: make the reader lean forward and need the next sentence.",
      middle: "Paste a middle paragraph. I'll look at momentum, specificity, and whether you're staying inside the story or drifting into summary.",
      closing: "Paste your closing paragraph. I'll check if it earns its ending — or if it's explaining what we should have felt."
    }
    setMessages([{ role: 'ai', text: openings[section] }])
  }

  function handleKey(e) {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send() }
  }

  function uploadSamples() {
    const fi = document.createElement('input')
    fi.type = 'file'; fi.accept = '.txt,.pdf,.doc,.docx'; fi.multiple = true
    fi.onchange = () => {
      if (!fi.files.length) return
      const newStrength = Math.min(100, fpStrength + fi.files.length * 35)
      setFpStrength(newStrength)
      if (mode !== 'score') {
        setMessages(prev => [...prev, { role: 'ai', text: `Got it — added ${fi.files.length} writing sample${fi.files.length > 1 ? 's' : ''} to your voice fingerprint. My coaching will now be tuned to how you actually write.` }])
      }
    }
    fi.click()
  }

  const userName = user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'Student'
  const userInitial = userName.charAt(0).toUpperCase()

  // ══════════ LANDING PAGE ══════════
  if (view === 'landing') return (
    <>
      <Head><title>Quill — Find your story</title></Head>
      <div style={s.landingWrap}>
        <nav style={s.nav}>
          <div style={s.logoWrap}>{LOGO}<span style={s.logoName}>Quill</span></div>
          <div style={s.navActions}>
            <button style={s.btnGhost} onClick={() => setView('login')}>Sign in</button>
            <button style={s.btnSolid} onClick={() => setView('login')}>Get started — it's free</button>
          </div>
        </nav>

        <section style={s.hero}>
          <div style={s.heroEyebrow}>
            <span style={s.heroRule}/> College essay coaching, reimagined <span style={s.heroRule}/>
          </div>
          <h1 style={s.heroH1}>Find your<br/><em style={s.heroEm}>story.</em></h1>
          <p style={s.heroSub}>Not an essay generator. A coach that asks the right questions until something real surfaces — then helps you put it on the page in your voice.</p>
          <div style={s.heroActions}>
            <button style={s.btnGoogle} onClick={googleLogin}>{GOOGLE_ICON} Continue with Google</button>
            <div style={s.dividerRow}><span style={s.dividerLine}/><span style={{ fontSize: 12, color: 'var(--ink-muted)' }}>or</span><span style={s.dividerLine}/></div>
            <button style={s.btnEmail} onClick={() => setView('login')}>Sign up with email</button>
            <p style={s.heroFine}>Free to start — no credit card required</p>
          </div>

          {waitlistStatus === 'success' ? (
            <div style={{ marginTop: 32, padding: '16px 24px', background: 'var(--accent-soft)', border: '1px solid var(--accent-border)', borderRadius: 10, maxWidth: 380, textAlign: 'center' }}>
              <p style={{ fontSize: 14, color: 'var(--accent)', lineHeight: 1.6 }}>You're on the list. Check your inbox for a note from us.</p>
            </div>
          ) : (
            <div style={{ marginTop: 32, maxWidth: 380, width: '100%' }}>
              <p style={{ fontSize: 13, color: 'var(--ink-muted)', marginBottom: 10, textAlign: 'center' }}>Not ready to sign up? Join the waitlist.</p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="email"
                  placeholder="your@email.com"
                  value={waitlistEmail}
                  onChange={e => setWaitlistEmail(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && joinWaitlist()}
                  style={{ flex: 1, padding: '10px 14px', background: 'var(--paper)', border: '1px solid var(--rule)', borderRadius: 8, fontSize: 14, color: 'var(--ink)', outline: 'none', fontFamily: 'DM Sans, sans-serif' }}
                />
                <button
                  onClick={joinWaitlist}
                  disabled={waitlistStatus === 'loading'}
                  style={{ padding: '10px 18px', background: 'var(--ink)', color: 'white', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 500, cursor: 'pointer', whiteSpace: 'nowrap', opacity: waitlistStatus === 'loading' ? 0.6 : 1 }}
                >
                  {waitlistStatus === 'loading' ? 'Joining…' : 'Join waitlist'}
                </button>
              </div>
              {waitlistStatus === 'error' && <p style={{ fontSize: 12, color: '#c0392b', marginTop: 6 }}>Something went wrong — try again.</p>}
            </div>
          )}
        </section>

        <div style={s.proof}>
          {[['8','Quality engine rules'],['3','Coaching modes'],['650','Word limit, mastered'],['0','Generic essays written']].map(([num, label], i, arr) => (
            <>
              <div key={label} style={s.proofStat}><span style={s.proofNum}>{num}</span><span style={s.proofLabel}>{label}</span></div>
              {i < arr.length - 1 && <div key={`sep${i}`} style={s.proofSep}/>}
            </>
          ))}
        </div>

        <section style={s.features}>
          <div style={s.featuresLabel}>How it works</div>
          <div style={s.featuresGrid}>
            {[
              ['Story first', 'Quill interviews you with probing questions until something real and specific surfaces — before a single word of your essay is written.'],
              ['Your voice, kept', 'Upload your own writing and Quill learns your rhythm, vocabulary, and tone — so every suggestion sounds like you, not an AI.'],
              ['Sentence scoring', 'Paste any draft and see every sentence scored green, yellow, or red — with exactly why, and how to fix it.']
            ].map(([title, desc]) => (
              <div key={title} style={s.featureCard}>
                <div style={s.featureTitle}>{title}</div>
                <div style={s.featureDesc}>{desc}</div>
              </div>
            ))}
          </div>
        </section>

        <section style={s.essaysStrip}>
          <div style={s.essaysLabel}>From the quality engine</div>
          <div style={s.essaysHead}>What great looks like — and what doesn't</div>
          <div style={s.essayCards}>
            {[
              ['Strong opening', '"As I enter the double doors, the smell of freshly rolled biscuits hits me almost instantly." Drops you into a scene. No thesis. No preamble.'],
              ['Red flag phrase', '"I\'ve always been passionate about science." Every application says this. It tells the reader nothing about you specifically.'],
              ['Proper noun rule', '"Lab 304, Hudson Hall" beats "the lab" every time. Specificity is the antidote to genericness.'],
              ['Real tension', '"I considered quitting." Every great essay has a moment of doubt. Triumph without struggle is just a resume.'],
            ].map(([tag, text]) => (
              <div key={tag} style={s.essayCard}>
                <div style={s.essayCardTag}>{tag}</div>
                <div style={s.essayCardText}>{text}</div>
              </div>
            ))}
          </div>
        </section>

        <section style={s.ctaSection}>
          <h2 style={s.ctaH2}>Your story is already there.</h2>
          <p style={s.ctaSub}>Quill just helps you find it.</p>
          <button style={{ ...s.btnGoogle, margin: '0 auto' }} onClick={googleLogin}>{GOOGLE_ICON} Continue with Google — it's free</button>
        </section>

        <footer style={s.footer}>
          <div style={s.logoWrap}>{LOGO}<span style={{ ...s.logoName, color: 'var(--ink-muted)', fontSize: 14 }}>Quill</span></div>
          <p style={s.footerText}>Built for students. Obsessed with authenticity.</p>
        </footer>
      </div>
    </>
  )

  // ══════════ LOGIN PAGE ══════════
  if (view === 'login') {
    return (
      <>
        <Head><title>Quill — Sign in</title></Head>
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--paper-warm)' }}>
          <div style={s.loginCard}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 24 }}>{LOGO}<span style={s.logoName}>Quill</span></div>
            <div style={s.loginTitle}>{authMode === 'signin' ? 'Welcome back' : 'Find your story'}</div>
            <div style={s.loginSub}>{authMode === 'signin' ? 'Sign in to continue your essay.' : 'Create a free account to start your personal statement.'}</div>
            <button style={{ ...s.btnGoogle, marginBottom: 16, width: '100%' }} onClick={googleLogin}>{GOOGLE_ICON} Continue with Google</button>
            <div style={s.loginDivider}>
              <span style={s.dividerLine}/><span style={{ fontSize: 12, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>{authMode === 'signin' ? 'or sign in with email' : 'or sign up with email'}</span><span style={s.dividerLine}/>
            </div>
            <input style={s.loginInput} type="email" placeholder="Email address" value={email} onChange={e => setEmail(e.target.value)} onKeyDown={e => e.key === 'Enter' && emailLogin()}/>
            <input style={s.loginInput} type="password" placeholder={authMode === 'signin' ? 'Password' : 'Create a password'} value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && emailLogin()}/>
            <button style={s.loginSubmit} onClick={() => emailLogin()}>{authMode === 'signin' ? 'Sign in' : 'Create free account'}</button>
            <div style={s.loginFine}>
              {authMode === 'signin' ? (
                <>Don't have an account? <span style={{ color: 'var(--accent)', cursor: 'pointer' }} onClick={() => setAuthMode('signup')}>Sign up</span></>
              ) : (
                <>Already have an account? <span style={{ color: 'var(--accent)', cursor: 'pointer' }} onClick={() => setAuthMode('signin')}>Sign in</span></>
              )}
            </div>
            <div style={{ ...s.loginFine, marginTop: 8 }}><span style={{ color: 'var(--accent)', cursor: 'pointer' }} onClick={() => setView('landing')}>← Back</span></div>
          </div>
        </div>
      </>
    )
  }

  // ══════════ APP ══════════
  return (
    <>
      <Head><title>Quill</title></Head>
      <div style={s.appShell}>

        {/* Sidebar */}
        <aside style={s.sidebar}>
          <div style={s.sidebarLogo} onClick={() => setView('landing')}>{LOGO}<span style={s.sidebarLogoText}>Quill</span></div>

          <div style={s.userRow}>
            <div style={s.userAvatar}>{userInitial}</div>
            <span style={s.userName}>{userName}</span>
          </div>

          <div style={s.sidebarSection}>
            <div style={s.sidebarLbl}>Your essay</div>
            <button style={{ ...s.navItem, ...s.navItemActive }}>
              <span style={{ ...s.navDot, ...s.navDotActive }}/> Personal statement
            </button>
            <button style={{ ...s.navItem, fontSize: 12, color: 'var(--accent)', opacity: 0.7 }} onClick={() => alert('Supplements coming soon — finish your personal statement first.')}>
              + Add supplement
            </button>
          </div>

          <div style={s.sidebarFooter}>
            <div style={s.fpCard}>
              <p style={s.fpCardText}>Add your writing so suggestions sound more like you.</p>
              <div style={s.fpLabel}>Voice fingerprint — {fpStrength}%</div>
              <div style={s.fpBarWrap}><div style={{ ...s.fpBar, width: `${fpStrength}%` }}/></div>
              <button style={s.fpBtn} onClick={uploadSamples}>Upload writing samples</button>
            </div>
            <button style={{ ...s.fpBtn, color: 'var(--ink-muted)', borderColor: 'var(--rule)' }} onClick={signOut}>Sign out</button>
          </div>
        </aside>

        {/* Main */}
        <div style={s.appMain}>
          <div style={s.topbar}>
            <div>
              <div style={s.topbarTitle}>Personal statement</div>
              <div style={s.topbarMeta}>Common App · 650 words</div>
            </div>
            <div style={s.modeTabs}>
              {['brainstorm','coach','score'].map(m => (
                <button key={m} style={{ ...s.modeTab, ...(mode === m ? s.modeTabActive : {}) }} onClick={() => switchMode(m)}>
                  {m.charAt(0).toUpperCase() + m.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Conversation (brainstorm + coach) */}
          {mode !== 'score' && (
            <>
              <div ref={convRef} style={s.conv}>
                {messages.map((msg, i) => (
                  <div key={i} style={{ ...s.bubble, animation: 'fadeUp 0.35s ease both' }}>
                    <div style={{ ...s.bubbleLabel, ...(msg.role === 'ai' ? s.bubbleLabelAi : {}) }}>
                      {msg.role === 'ai' ? 'Quill' : userName}
                    </div>
                    <div style={{ ...s.bubbleText, ...(msg.role === 'user' ? s.bubbleTextUser : {}) }}>
                      {msg.text}
                    </div>
                    {msg.role === 'ai' && mode === 'coach' && i === messages.length - 1 && !typing && (
                      <button
                        onClick={requestAlternatives}
                        style={{
                          marginTop: 10, fontSize: 12, fontWeight: 500,
                          color: 'var(--accent)', background: 'var(--accent-soft)',
                          border: '1px solid var(--accent-border)', borderRadius: 6,
                          padding: '5px 12px', cursor: 'pointer', display: 'inline-flex',
                          alignItems: 'center', gap: 6
                        }}
                      >
                        Show me alternatives
                      </button>
                    )}
                  </div>
                ))}
                {typing && <TypingIndicator />}
                {showNudge && fpStrength === 0 && (
                  <div style={s.nudge}>
                    Quill is coaching from a general voice right now. <strong>Upload your writing samples</strong> so suggestions match how you actually write.
                    <button style={s.nudgeBtn} onClick={() => { uploadSamples(); setShowNudge(false) }}>Upload</button>
                    <button style={{ ...s.nudgeBtn, marginLeft: 4 }} onClick={() => setShowNudge(false)}>Dismiss</button>
                  </div>
                )}
              </div>

              <div style={s.inputArea}>
                {mode === 'coach' && (
                  <div style={{ display: 'flex', gap: 4, background: 'var(--paper-warm)', border: '1px solid var(--rule)', borderRadius: 8, padding: 3, width: 'fit-content' }}>
                    {[['opening','Opening'],['middle','Middle'],['closing','Closing']].map(([val, label]) => (
                      <button
                        key={val}
                        onClick={() => switchCoachSection(val)}
                        style={{
                          fontSize: 12, fontWeight: 500, padding: '5px 14px', borderRadius: 6,
                          border: 'none', cursor: 'pointer', transition: 'all 0.15s',
                          background: coachSection === val ? 'var(--paper)' : 'transparent',
                          color: coachSection === val ? 'var(--ink)' : 'var(--ink-muted)',
                          boxShadow: coachSection === val ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                        }}
                      >{label}</button>
                    ))}
                  </div>
                )}
                <div style={s.textareaWrap}>
                  <textarea
                    ref={inputRef}
                    style={s.textarea}
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKey}
                    placeholder={mode === 'coach' ? `Paste your ${coachSection} paragraph here…` : 'Write anything — a memory, a feeling, a half-formed idea…'}
                  />
                  <button
                    style={{ ...s.sendBtn, ...(input.trim() ? {} : s.sendBtnDisabled) }}
                    onClick={send}
                    disabled={!input.trim()}
                  >
                    <svg width="13" height="13" viewBox="0 0 14 14" fill="none"><path d="M1 7h12M8 3l5 4-5 4" stroke="white" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                </div>
                <div style={s.inputHint}>Enter to send · Shift+Enter for new line</div>
              </div>
            </>
          )}

          {/* Score view */}
          {mode === 'score' && (
            <div style={s.scoreView}>
              <textarea
                style={s.scoreTextarea}
                value={scoreText}
                onChange={e => setScoreText(e.target.value)}
                placeholder="Paste your draft here — I'll score every sentence and tell you exactly what's working and what isn't."
              />
              <button style={s.scoreRunBtn} onClick={runScore} disabled={scoring}>
                {scoring ? 'Scoring…' : 'Score my essay'}
              </button>

              {scoreResult && !scoreResult.error && (
                <div style={s.scoreBlock}>
                  <div style={s.scoreRow}>
                    <div style={s.scorePill}><ScoreDot n={scoreResult.compelling}/> Compelling {scoreResult.compelling}/100</div>
                    <div style={s.scorePill}><ScoreDot n={scoreResult.authentic}/> Authentic {scoreResult.authentic}/100</div>
                  </div>
                  {scoreResult.topFeedback && <div style={s.scoreFeedback}>{scoreResult.topFeedback}</div>}
                  <div style={s.essayScored}>
                    {(scoreResult.sentences || []).map((sent, i) => {
                      const bg = sent.score === 'green' ? '#d4edda' : sent.score === 'yellow' ? '#fff3cd' : '#f8d7da'
                      return <span key={i} style={{ background: bg, borderRadius: 2, padding: '1px 3px', cursor: 'default' }} title={sent.reason}>{sent.text} </span>
                    })}
                  </div>
                  <div style={s.scoreLegend}>
                    {[['#d4edda','Strong'],['#fff3cd','Needs work'],['#f8d7da','Rework']].map(([bg, label]) => (
                      <div key={label} style={s.legendItem}><div style={{ ...s.legendSwatch, background: bg }}/>{label}</div>
                    ))}
                    <span style={{ fontSize: 11, color: 'var(--ink-muted)', marginLeft: 'auto' }}>Hover sentences for detail</span>
                  </div>
                </div>
              )}
              {scoreResult?.error && <p style={{ fontSize: 13, color: '#c0392b' }}>Error: {scoreResult.error}</p>}
            </div>
          )}
        </div>
      </div>
      <style>{`@keyframes fadeUp { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }`}</style>
    </>
  )
}