import { createClient } from '@supabase/supabase-js'

export default async function handler(req, res) {
  const authHeader = req.headers.authorization
  if (!authHeader) return res.status(401).json({ error: 'Unauthorized' })
  const token = authHeader.replace('Bearer ', '')
  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: `Bearer ${token}` } } }
  )
  const { data: { user }, error: authError } = await supabase.auth.getUser(token)
  if (authError || !user) return res.status(401).json({ error: 'Unauthorized' })

  if (req.method === 'GET') {
    const { data, error } = await supabase.from('essays').select('*').eq('user_id', user.id).order('updated_at', { ascending: false })
    if (error) return res.status(500).json({ error: error.message })
    return res.status(200).json({ essays: data })
  }

  if (req.method === 'POST') {
    const { id, messages, turns, story_card, draft } = req.body
    if (id) {
      const updates = { updated_at: new Date().toISOString() }
      if (messages !== undefined) updates.messages = messages
      if (turns !== undefined) updates.turns = turns
      if (story_card !== undefined) updates.story_card = story_card
      if (draft !== undefined) updates.draft = draft
      const { data, error } = await supabase.from('essays').update(updates).eq('id', id).eq('user_id', user.id).select().single()
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ essay: data })
    } else {
      const { data, error } = await supabase.from('essays').insert([{ user_id: user.id, messages: messages || [], turns: turns || 0 }]).select().single()
      if (error) return res.status(500).json({ error: error.message })
      return res.status(200).json({ essay: data })
    }
  }
  return res.status(405).json({ error: 'Method not allowed' })
}