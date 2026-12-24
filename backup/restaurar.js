// Restaura um backup no Firestore. Uso (na raiz do projeto):
//   node backup/restaurar.js 2026-12-24              só compara, não grava nada
//   node backup/restaurar.js 2026-12-24 --gravar     grava o que estiver diferente ou faltando
// Nunca apaga: ninjas criados depois do backup continuam no banco.
const fs = require('fs'), path = require('path');
const key = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8').match(/apiKey:\s*"([^"]+)"/)[1];
const dia = process.argv[2], gravar = process.argv.includes('--gravar');
if (!dia) { console.error('Diga a data do backup, ex.: node backup/restaurar.js 2026-12-24'); process.exit(1); }
const dir = path.join(__dirname, dia), api = 'https://firestore.googleapis.com/v1/';

// Compara sem depender da ordem dos campos.
const igual = (a, b) => JSON.stringify(Object.keys(a).sort().map(k => [k, a[k]])) ===
  JSON.stringify(Object.keys(b).sort().map(k => [k, b[k]]));

(async () => {
  for (const arquivo of fs.readdirSync(dir).filter(f => f.endsWith('.json'))) {
    let iguais = 0, faltando = 0, diferentes = 0;
    for (const doc of JSON.parse(fs.readFileSync(path.join(dir, arquivo), 'utf8'))) {
      const url = api + doc.name + '?key=' + key;
      const atual = await fetch(url);
      if (atual.status === 404) faltando++;
      else if (!atual.ok) throw new Error(arquivo + ': leitura falhou (' + atual.status + ')');
      else if (igual((await atual.json()).fields || {}, doc.fields || {})) { iguais++; continue; }
      else diferentes++;
      if (gravar) {
        const r = await fetch(url, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ fields: doc.fields }) });
        if (!r.ok) throw new Error(arquivo + ': gravação falhou (' + r.status + ')');
      }
    }
    console.log(arquivo.replace('.json', '').padEnd(22), 'iguais', iguais, '| diferentes', diferentes, '| faltando', faltando);
  }
  console.log(gravar ? 'Restauração concluída.' : 'Nada foi gravado. Use --gravar para restaurar.');
})().catch(e => { console.error(e.message); process.exit(1); });
