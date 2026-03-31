import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
)

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const { email } = req.body
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email required' })
  }

  // Save to Supabase
  const { error: dbError } = await supabase
    .from('waitlist')
    .insert([{ email: email.toLowerCase().trim() }])

  if (dbError) {
    if (dbError.code === '23505') {
      // Duplicate email — still send them back a success so they don't know
      return res.status(200).json({ success: true })
    }
    return res.status(500).json({ error: dbError.message })
  }

  // Send welcome email via Resend
  const resendKey = process.env.RESEND_API_KEY
  if (resendKey) {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${resendKey}`
      },
      body: JSON.stringify({
        from: 'Quill <onboarding@resend.dev>',
        to: email,
        subject: "You're on the list — Quill",
        html: `
          <div style="font-family: Georgia, serif; max-width: 520px; margin: 0 auto; padding: 48px 24px; color: #1a1814;">
            <div style="margin-bottom: 32px;">
              <span style="font-size: 18px; font-weight: 500; color: #1a1814;">Quill</span>
            </div>
            <h1 style="font-size: 28px; font-weight: 500; line-height: 1.3; margin-bottom: 20px; color: #1a1814;">
              Your story is already there.
            </h1>
            <p style="font-size: 16px; line-height: 1.7; color: #4a4740; margin-bottom: 16px;">
              You're on the list. We'll reach out when Quill is ready for you.
            </p>
            <p style="font-size: 16px; line-height: 1.7; color: #4a4740; margin-bottom: 32px;">
              In the meantime — the best thing you can do is write down a memory that keeps coming back to you. Not for the essay yet. Just for yourself. The specifics: what you heard, what you smelled, who was there, what nobody else noticed but you.
            </p>
            <p style="font-size: 16px; line-height: 1.7; color: #4a4740; margin-bottom: 32px;">
              That's where your essay lives.
            </p>
            <div style="border-top: 1px solid #e8e5e0; padding-top: 24px; margin-top: 24px;">
              <p style="font-size: 13px; color: #9a9690; margin: 0;">
                Quill — college essay coaching, reimagined.<br/>
                You received this because you signed up at quill-app-self.vercel.app
              </p>
            </div>
          </div>
        `
      })
    })
  }

  return res.status(200).json({ success: true })
}