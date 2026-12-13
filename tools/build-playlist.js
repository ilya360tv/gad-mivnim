/* בונה את media/music/playlist.json מכל קבצי ה-MP3 שבתיקייה. הרצה: node tools/build-playlist.js */
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'media', 'music');
const files = fs.readdirSync(dir).filter(f => /\.mp3$/i.test(f)).sort((a, b) => a.localeCompare(b, 'he', { numeric: true }));
const list = files.map(f => ({ title: f.replace(/\.mp3$/i, '').replace(/[_-]+/g, ' ').trim(), file: f }));
fs.writeFileSync(path.join(dir, 'playlist.json'), JSON.stringify(list, null, 2) + '\n');
console.log(list.length + ' tracks -> media/music/playlist.json');
