import Stripe from 'stripe'
import { createClient } from '@supabase/supabase-js'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  const authHeader = req.headers.authorization
  if (!authHeader) return res.status(401).json({ error: 'Unauthorized' })

  const token = authHeader.replace('Bearer ', '')

  // Use user-authenticated client to get user
  const userClient = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  )

  const { data: { user }, error: authError } = await userClient.auth.getUser(token)
  if (authError || !user) return res.status(401).json({ error: 'Unauthorized' })

  const { session_id } = req.body
  if (!session_id) return res.status(400).json({ error: 'Missing session_id' })

  try {
    const session = await stripe.checkout.sessions.retrieve(session_id)

    if (session.payment_status === 'paid') {
      // Use user-authenticated client — RLS allows users to write their own profile
      const { error: upsertError } = await userClient
        .from('profiles')
        .upsert({
          user_id: user.id,
          plan: 'basic',
          stripe_customer_id: session.customer,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' })

      if (upsertError) {
          return res.status(500).json({ error: upsertError.message })
      }

      return res.status(200).json({ premium: true })
    }

    return res.status(200).json({ premium: false, status: session.payment_status })
  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}