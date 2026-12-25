// Joins the parts into one file, docs/index.html, which GitHub Pages serves. Also stamps the offline cache.
const fs = require('fs'), p = f => __dirname + '/' + f, r = f => fs.readFileSync(p(f), 'utf8');
const js = ['engine.js', 'sprites.js', 'audio.js', 'app.js'].map(f => `<script>\n${r(f)}</script>`).join('\n');
fs.mkdirSync(p('docs'), { recursive: true }); fs.writeFileSync(p('docs/index.html'), r('page.html').replace('<!--SCRIPTS-->', () => js)); console.log('docs/index.html', fs.statSync(p('docs/index.html')).size, 'bytes');

const html = r('docs/index.html'), stamp = require('crypto').createHash('sha1').update(html).digest('hex').slice(0, 10);
fs.writeFileSync(p('docs/sw.js'), r('sw.js').replace('STAMP', stamp));
fs.writeFileSync(p('docs/manifest.webmanifest'), JSON.stringify({ name: 'Chris-mas Football', short_name: 'Chris-mas', start_url: './', scope: './', display: 'standalone', background_color: '#8f1420', theme_color: '#8f1420', icons: [192, 512].map(n => ({ src: `icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any maskable' })) }, null, 1));
