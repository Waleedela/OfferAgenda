from pathlib import Path
import re, base64
root=Path(__file__).resolve().parent
html=(root/'index.html').read_text()
css=(root/'styles.css').read_text()
html=re.sub(r'<link rel="icon"[^>]*><link rel="manifest"[^>]*><link rel="stylesheet" href="styles.css">',lambda m:'<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+base64.b64encode((root/'icon.svg').read_bytes()).decode()+'"><style>'+css+'</style>',html)
parts=[]
for filename in ('model.js','i18n.js','app.js'):
    js=(root/'src'/filename).read_text()
    js=re.sub(r'^import .*?;\s*\n','',js,flags=re.M)
    js=re.sub(r'^export (?=(const|function)\b)','',js,flags=re.M)
    if filename=='app.js':
        js=js.replace("if('serviceWorker' in navigator && ['https:','http:'].includes(location.protocol))navigator.serviceWorker.register('./sw.js').catch(()=>{});","")
    parts.append(js)
html=html.replace('<script type="module" src="src/app.js"></script>','<script>"use strict";\n'+'\n'.join(parts)+'\n</script>')
out=root.parent/'OfferAgenda-v1.3.3-Preview.html'
out.write_text(html)
print(out)
