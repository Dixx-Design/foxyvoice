export default async function handler(req, res) {
  // Hanya izinkan metode POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'GEMINI_API_KEY belum diset di Vercel' });
  }

  try {
    const { message, history = [] } = req.body;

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

    // Susun riwayat obrolan (ambil maks 6 pesan terakhir biar tetap ringan)
    const contents = [
      ...history.slice(-6),
      { role: 'user', parts: [{ text: message }] }
    ];

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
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

    const data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || 'Gagal menghubungi Gemini' });
    }

    const reply = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || 'Wah seru banget! Yuk kita bilang, awesome!';

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}
