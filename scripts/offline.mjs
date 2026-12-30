// Pack the production assets into a single file for local play without a server.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const text = (file) => readFileSync('dist/' + file, 'utf8')
const mime = {
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  woff: 'font/woff',
  woff2: 'font/woff2',
  svg: 'image/svg+xml',
}
function uri(path) {
  const type = mime[path.split('.').pop()]
  if (!type) throw Error('Unexpected asset ' + path)
  return 'data:' + type + ';base64,' + readFileSync('dist' + path, 'base64')
}
const assets = {}
for (const folder of ['art', 'audio']) {
  for (const file of readdirSync('dist/' + folder)) {
    const key = '/' + folder + '/' + file
    assets[key] = uri(key)
  }
}
const notices = text('THIRD-PARTY-NOTICES.txt').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const html = text('index.html')
  .replace('</body>', () => '<template id="third-party-notices">' + notices + '</template></body>')
  .replace(/<link rel="preload"[^>]*>/g, '')
  .replace('/mark.svg', uri('/mark.svg'))
  .replace(/<link rel="stylesheet"[^>]*href="\/([^"]+)"[^>]*>/, (_, file) => {
    const css = text(file).replace(/url\(["']?(\/[^"')]+)["']?\)/g, (_, key) => {
      if (key.startsWith('/art/')) return 'var(--' + key.split('/').pop().split('.')[0] + ')'
      return 'url(' + uri(key) + ')'
    })
    return '<style>' + css + '</style>'
  })
  .replace(
    /<script type="module"[^>]*src="\/([^"]+)"[^>]*><\/script>/,
    (_, file) =>
      '<script>window.emberfallAssets=' +
      JSON.stringify(assets) +
      ';for(const name of ["actors","icons","kingdom","people","legion","firstlight","farports","tides","finn"]) document.documentElement.style.setProperty("--"+name,"url("+window.emberfallAssets["/art/"+name+".webp"]+")")</script>' +
      '<script type="module">' +
      text(file).replaceAll('</script', '<\\/script') +
      '</script>',
  )
if (/(src|href)="\//.test(html)) throw Error('Unpacked resource detected')
writeFileSync('dist/Emberfall.html', html)
console.log('Saved dist/Emberfall.html')
