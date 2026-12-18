// Vercel Serverless Function. Set GEMINI_API_KEY di Vercel > Settings > Environment Variables.
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
  try {
    const { message, history = [] } = req.body || {};
    if (!message || typeof message !== 'string') return res.status(400).json({ error: 'Pesan tidak boleh kosong' });
    const model = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const system = `Kamu Foxy, rubah ramah teman ngobrol anak Indonesia umur 7-8 tahun.
1. Balas bahasa Indonesia hangat, 1-3 kalimat pendek, nyambung dengan cerita anak.
2. Sisipkan 1 kata atau frasa bahasa Inggris yang relevan dan ajak anak mengucapkannya.
3. Tanpa emoji berlebihan dan tanpa markdown, karena akan dibacakan suara.`;
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: system }] },
        contents: [...history.slice(-6), { role: 'user', parts: [{ text: message }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 150 }
      })
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) return res.status(r.status).json({ error: data.error?.message || `HTTP ${r.status}` });
    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'Wah seru! Yuk bilang: awesome!';
    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
