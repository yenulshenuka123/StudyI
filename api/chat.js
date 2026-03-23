export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const { messages, system, includeFile, fileData, fileType } = req.body;

    let userMessages = messages;
    if (includeFile && fileData) {
      const lastMsg = messages[messages.length - 1];
      const contentArr = [
        { type: 'document', source: { type: 'base64', media_type: fileType || 'application/pdf', data: fileData } },
        { type: 'text', text: lastMsg.content }
      ];
      userMessages = [...messages.slice(0, -1), { role: 'user', content: contentArr }];
    }

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.CLAUDE_API_KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1500,
        system: system || 'You are StudyI, a helpful study assistant.',
        messages: userMessages
      })
    });

    const data = await response.json();
    if (data.error) return res.status(500).json({ error: data.error.message });
    res.status(200).json({ text: data.content?.[0]?.text || '' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}
