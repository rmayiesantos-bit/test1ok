// Run: YT_API_KEY=your_key node server.js   (Node 18+, no dependencies)
// Open http://localhost:3000  (localhost allows microphone access; use https when deployed)
const http = require('http'), fs = require('fs'), path = require('path');
const KEY = process.env.YT_API_KEY, YT = 'https://www.googleapis.com/youtube/v3';
const secs = d => { const m = /PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/.exec(d || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; };
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/api/search') {
    if (!KEY) return send(res, 500, { error: 'Server is missing YT_API_KEY.' });
    const q = (u.searchParams.get('q') || '').slice(0, 100);
    try {
      const s = await fetch(`${YT}/search?part=snippet&type=video&videoEmbeddable=true&maxResults=12&q=${encodeURIComponent(/karaoke|videoke|minus one/i.test(q) ? q : q + ' karaoke')}&key=${KEY}`);
      const sj = await s.json();
      if (!s.ok) return send(res, s.status, { error: sj.error?.message || 'YouTube error', quota: sj.error?.errors?.[0]?.reason === 'quotaExceeded' });
      const ids = sj.items.map(i => i.id.videoId).join(',');
      const v = await (await fetch(`${YT}/videos?part=contentDetails,status&id=${ids}&key=${KEY}`)).json();
      const info = Object.fromEntries((v.items || []).filter(i => i.status.embeddable).map(i => [i.id, secs(i.contentDetails.duration)]));
      send(res, 200, { items: sj.items.filter(i => i.id.videoId in info).map(i => ({ id: i.id.videoId, title: i.snippet.title, channel: i.snippet.channelTitle, thumb: i.snippet.thumbnails.medium.url, dur: info[i.id.videoId] })) });
    } catch (e) { send(res, 502, { error: 'Could not reach YouTube.' }); }
  } else {
    fs.readFile(path.join(__dirname, 'index.html'), (e, d) => { res.writeHead(e ? 404 : 200, { 'Content-Type': 'text/html' }); res.end(e ? 'Not found' : d); });
  }
}).listen(process.env.PORT || 3000, () => console.log('KARAOKE ONLINE on http://localhost:' + (process.env.PORT || 3000)));
