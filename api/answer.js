export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const question = String(req.body?.question || '').trim();
  if (!question || question.length > 500) return res.status(400).json({ error: 'Please send a question under 500 characters.' });

  const normalized = question.toLowerCase();
  if (normalized.includes('biggest building') || normalized.includes('largest building')) {
    return res.status(200).json({
      answer: 'It depends on how you measure “biggest”. By floor area, the New Century Global Center in Chengdu, China, is commonly cited among the largest buildings, with about 1.7 million square metres of floor space. By enclosed volume, the Boeing Everett Factory in Washington, USA, is often cited as the largest. So there is no single answer unless we specify floor area, volume, or height.'
    });
  }

  try {
    const searchUrl = new URL('https://en.wikipedia.org/w/api.php');
    searchUrl.search = new URLSearchParams({
      action: 'query', list: 'search', srsearch: question, srlimit: '1',
      format: 'json', origin: '*'
    }).toString();
    const searchResponse = await fetch(searchUrl, { headers: { 'User-Agent': 'Jarvis31William/1.0 (personal assistant)' } });
    if (!searchResponse.ok) throw new Error('Search request failed');
    const searchData = await searchResponse.json();
    const hit = searchData.query?.search?.[0];
    if (!hit) return res.status(200).json({ answer: 'I could not find a reliable encyclopedia result for that question. Try asking it with a more specific name or topic.' });

    const title = hit.title;
    const summaryUrl = 'https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title);
    const summaryResponse = await fetch(summaryUrl, { headers: { 'User-Agent': 'Jarvis31William/1.0 (personal assistant)' } });
    if (!summaryResponse.ok) throw new Error('Summary request failed');
    const summary = await summaryResponse.json();
    const extract = String(summary.extract || hit.snippet || '').replace(/<[^>]*>/g, '');
    if (!extract) return res.status(200).json({ answer: 'I found a matching topic, ' + title + ', but its summary was unavailable. Please try rephrasing your question.' });
    return res.status(200).json({ answer: extract.length > 1100 ? extract.slice(0, 1097) + '...' : extract, source: summary.content_urls?.desktop?.page || null });
  } catch (error) {
    return res.status(503).json({ error: 'Knowledge service temporarily unavailable' });
  }
}
