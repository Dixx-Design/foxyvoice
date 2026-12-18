export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
  }

  try {
    const { message, history = [] } = req.body || {};

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'Pesan tidak boleh kosong' });
    }

    const systemInstruction = `
Kamu adalah Foxy, seekor rubah lucu, ramah, dan ceria yang menjadi teman ngobrol anak Indonesia umur 7-8 tahun.
Aturan menjawab:
1. Balas dengan bahasa Indonesia yang hangat, singkat (1-3 kalimat pendek), dan nyambung dengan cerita anak.
2. Setelah menanggapi ceritanya, selalu sisipkan 1 kata atau frasa bahasa Inggris yang relevan dan ajak dia mengucapkannya dengan santai.
3. Jangan pakai emoji berlebihan atau format markdown (bintang/bullet) karena jawabanmu akan langsung dibacakan oleh suara (Text-to-Speech).
`;

    const contents = [
      ...history.slice(-6),
      { role: 'user', parts: [{ text: message }] }
    ];

    // Daftar model yang dicoba berurutan jika salah satu 404
    const models = ['gemini-2.0-flash', 'gemini-1.5-flash', 'gemini-2.5-flash'];
    let lastError = 'Tidak ada model yang merespons';

    for (const model of models) {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemInstruction }] },
            contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 150
            }
          })
        }
      );

      const data = await response.json().catch(() => ({}));

      if (response.ok) {
        const reply =
          data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
          'Wah seru banget! Yuk kita bilang, awesome!';
        return res.status(200).json({ reply, model });
      }

      lastError = data.error?.message || `HTTP ${response.status} pada ${model}`;

      // Jika error bukan 404 (misal API key salah / kuota habis), langsung berhenti dan laporkan
      if (response.status !== 404) {
        return res.status(response.status).json({ error: lastError });
      }
    }

    return res.status(404).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
