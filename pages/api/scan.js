export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })
  const { draft, voiceContext } = req.body
  if (!draft) return res.status(400).json({ error: 'Missing draft' })
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return res.status(500).json({ error: 'API key not configured' })

  const systemPrompt = `You are a college essay editor. Read the full essay, understand its purpose and narrative arc, then grade every sentence.

GRADING RULES — apply in this order, first match wins:

1. ALWAYS CUT if sentence contains: "passionate", "from a young age", "taught me", "I realized", "I learned that", "changed my life", "made me who I am", "always known", "inspired me", "I have always", "this experience", "looking back"

2. ALWAYS CUT if sentence explains what the essay means or what the student learned: "This showed me...", "I now understand...", "This made me realize..."

3. ALWAYS WEAK if sentence states an emotion without showing it in a scene: "I felt proud", "I was nervous", "It was hard", "I was scared"

4. ALWAYS WEAK if sentence repeats what the previous sentence already said

5. For all other sentences — grade based on position in the essay:
   - STRONG: Specific, concrete, introduces new information, could only appear in THIS essay. Has proper nouns, sensory details, or specific moments.
   - GOOD: Functional for its position, earns its place, could be slightly sharper
   - WEAK: Vague where it should be concrete, or abstract without earning it through surrounding scene

IMPORTANT: Reason must sound like a direct coach — specific to their actual words, no jargon, no mention of rules.

Respond with ONLY valid JSON. No markdown fences. Start with { end with }:
{
  "purpose": "One sentence: what this essay is about and what it reveals about the student",
  "overall": "Two honest sentences: one strength, one most urgent problem. Reference specific sentences.",
  "issues": [
    {
      "sentence": "exact verbatim sentence from essay",
      "grade": "cut",
      "category": "red_flag_phrase",
      "reason": "Direct coach explanation referencing their actual words",
      "suggestion": "Concrete direction for weak/cut. Empty string for strong/good."
    }
  ]
}

Categories to use: scene, perception, reflection, transition, red_flag_phrase, redundant, abstract_drift, generic_emotion, over_explaining, strong_opening, authentic_voice, good_tension, specific_detail

Include EVERY sentence. Order: cut first, weak second, good third, strong last.${voiceContext ? '\n\nSTUDENT VOICE SAMPLES (flag sentences that drift from this register):\n' + voiceContext : ''}`

  try {
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Grade every sentence in this essay:\n\n${draft}` }
        ],
        temperature: 0.0,
        max_tokens: 4000
      })
    })

    if (!groqRes.ok) {
      const t = await groqRes.text()
      return res.status(groqRes.status).json({ error: t.slice(0, 200) })
    }

    const data = await groqRes.json()
    let raw = data.choices?.[0]?.message?.content || ''

    // Strip markdown fences
    raw = raw.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '').trim()

    // Find outermost JSON object
    let depth = 0, start = -1, end = -1
    for (let i = 0; i < raw.length; i++) {
      if (raw[i] === '{') { if (depth === 0) start = i; depth++ }
      else if (raw[i] === '}') { depth--; if (depth === 0) { end = i; break } }
    }

    if (start === -1 || end === -1) {
      return res.status(500).json({ error: 'Scan returned invalid format. Try again.' })
    }

    const parsed = JSON.parse(raw.slice(start, end + 1))

    // Compute stats in code
    const stats = { strong: 0, good: 0, weak: 0, cut: 0 }
    for (const issue of parsed.issues || []) {
      if (stats[issue.grade] !== undefined) stats[issue.grade]++
    }

    // Sort: cut → weak → good → strong
    const order = { cut: 0, weak: 1, good: 2, strong: 3 }
    const sorted = (parsed.issues || []).sort((a, b) => (order[a.grade] ?? 4) - (order[b.grade] ?? 4))

    return res.status(200).json({
      purpose: parsed.purpose || '',
      overall: parsed.overall || '',
      stats,
      issues: sorted
    })

  } catch (err) {
    return res.status(500).json({ error: err.message })
  }
}