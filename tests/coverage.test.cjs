'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = (file) => fs.readFileSync(path.join(__dirname,'..',file),'utf8');
const script = read('compare.js');
const locales = {en:'en',pt:'pt-BR',es:'es',fr:'fr',de:'de'};
const route = (locale) => '/knowledge-gap-finder/'+(locale==='en'?'':locale+'/');
const relative = (locale) => (locale==='en'?'':locale+'/')+'index.html';
function fixture(html) {
  const elements = new Map();
  const element = () => ({
    textContent:'', children:[], hidden:true, value:'',
    childrenFocus:false, fn:{}, addEventListener(event,fn){this.fn[event]=fn;},
    append(...children){this.children.push(...children);},
    replaceChildren(...children){this.children = children;},
    focus(){this.childrenFocus=true;},
  });
  function get(id) { if (!elements.has(id)) elements.set(id,element());return elements.get(id); }
  for (const id of ['labels','demo'])get(id).textContent=html.match(new RegExp('id="'+id+'" type="application/json">([^<]+)'))[1];
  const lang = html.match(/<html lang="([^"]+)">/)[1];
  vm.runInNewContext(script,{Intl,document:{documentElement:{lang},getElementById:get,createElement:element}});
  return {get,submit(){let stopped=false;get('checker').fn.submit({preventDefault(){stopped=true;}});assert.equal(stopped,true);},
    labels:JSON.parse(get('labels').textContent)};
}
const distinctContracts = {
  "en": {
    "ins": "Repeated entries count once after normalization. The result describes distinct topics, not ticket volume or severity.",
    "note": "Fictional example: five “VPN setup” entries and one “Printer offline” entry, with only VPN setup confirmed, give 1 of 2 distinct topics covered, not 5 of 6 tickets. Review actual asset and impact separately with the support owner; the result does not set priority, SLA or dispatch authorization.",
    "label": "Review the fictional ticket-scope example",
    "count": "Distinct topics confirmed: {covered} of {total}; to review: {gap}.",
    "href": "https://ziontechgroup.com/ticket-triage-ai/#triage-example"
  },
  "pt": {
    "ins": "Entradas repetidas contam uma vez após a normalização. O resultado descreve temas distintos, não o volume nem a gravidade dos chamados.",
    "note": "Exemplo fictício: cinco registros de “configuração de VPN” e um de “impressora offline”, com apenas VPN confirmada, dão 1 de 2 temas distintos cobertos, não 5 de 6 chamados. Revise separadamente o ativo e o impacto real com o responsável de suporte; o resultado não determina prioridade, SLA ou autorização de envio de técnico.",
    "label": "Veja o exemplo fictício de escopo do chamado",
    "count": "Temas distintos confirmados: {covered} de {total}; para revisar: {gap}.",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-pt-br.html#triage-example"
  },
  "es": {
    "ins": "Las entradas repetidas cuentan una sola vez tras la normalización. El resultado describe temas distintos, no el volumen ni la gravedad de las incidencias.",
    "note": "Ejemplo ficticio: cinco entradas de «configuración de VPN» y una de «impresora sin conexión», con solo VPN confirmada, dan 1 de 2 temas distintos cubiertos, no 5 de 6 incidencias. Revise por separado el activo y el impacto real con el responsable de soporte; el resultado no determina prioridad, SLA ni autorización de envío de técnicos.",
    "label": "Vea el ejemplo ficticio del alcance de la incidencia",
    "count": "Temas distintos confirmados: {covered} de {total}; por revisar: {gap}.",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-es.html#triage-example"
  },
  "fr": {
    "ins": "Les entrées répétées ne comptent qu’une fois après normalisation. Le résultat décrit des sujets distincts, pas le volume ni la gravité des tickets.",
    "note": "Exemple fictif : cinq entrées « configuration du VPN » et une « imprimante hors ligne », avec seulement le VPN confirmé, donnent 1 sujet distinct couvert sur 2, et non 5 tickets sur 6. Vérifiez séparément l’actif et l’impact réel avec le responsable du support ; le résultat ne fixe ni la priorité, ni le SLA, ni une autorisation d’intervention.",
    "label": "Voir l’exemple fictif du périmètre d’un ticket",
    "count": "Sujets distincts confirmés : {covered} sur {total} ; à vérifier : {gap}.",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-fr.html#triage-example"
  },
  "de": {
    "ins": "Wiederholte Einträge zählen nach der Normalisierung nur einmal. Das Ergebnis beschreibt unterschiedliche Themen, nicht Ticketanzahl oder Schweregrad.",
    "note": "Fiktives Beispiel: fünf Einträge „VPN-Einrichtung“ und ein Eintrag „Drucker offline“, wobei nur VPN bestätigt ist, ergeben 1 von 2 abgedeckten unterschiedlichen Themen, nicht 5 von 6 Tickets. Prüfen Sie Gerät und tatsächliche Auswirkungen getrennt mit der Supportkoordination; das Ergebnis bestimmt weder Priorität noch SLA oder Einsatzfreigabe.",
    "label": "Fiktives Beispiel zum Ticketumfang ansehen",
    "count": "Bestätigte unterschiedliche Themen: {covered} von {total}; zu prüfen: {gap}.",
    "href": "https://ziontechgroup.com/ticket-triage-ai/index-de.html#triage-example"
  }
};
function distinctContract(html, locale, lang) {
  const v=distinctContracts[locale];
  assert.ok(html.includes(v.ins+'</p>'));
  assert.ok(html.includes('<p id="distinct-topic-note">'+v.note+'</p>'));
  assert.ok(html.includes('<a id="triage-example-link" href="'+v.href+'" lang="'+lang+'" hreflang="'+lang+'">'+v.label+'</a>'));
  assert.equal((html.match(/(?:^|\s)id="triage-example-link"/g)||[]).length,1);
  assert.ok(html.indexOf('id="triage-example-link"')>html.indexOf('id="excerpt-demo"'));
  assert.equal(new URL(v.href).search,'');
  assert.equal(JSON.parse(html.match(/id="labels" type="application\/json">([^<]+)/)[1]).count,v.count);
  assert.ok(read('README.md').includes(v.href));
}
for (const [locale, lang] of Object.entries(locales)) {
  const html = read(relative(locale));
  test('locale navigation, deterministic results and invalid input: '+locale, () => {
    assert.ok(html.includes('<html lang="'+lang+'">'));
    assert.ok(html.includes('<link rel="canonical" href="https://ziontechgroup.com'+route(locale)+'">'));
    assert.match(html,/id="checker" hidden/);
    assert.ok(html.includes('/zion-app-network/projects-'+locale+'.html#p-knowledge-gap-finder'));
    assert.ok(html.includes('/'+locale+'/discovery/#dq'));
    const suffix=locale==='en'?'':'index-'+(locale==='pt'?'pt-br':locale)+'.html';
    const target='https://ziontechgroup.com/knowledge-base-copilot/'+suffix+'#snippet-check';
    assert.ok(html.includes('id="excerpt-demo" href="'+target+'" lang="'+lang+'" hreflang="'+lang+'"'));
    assert.equal((html.match(/id="excerpt-demo"/g)||[]).length,1);
    assert.ok(read('README.md').includes(target));
    assert.match(html,/<nav class="more"><a href="https:\/\/github.com\/Zion-support\/knowledge-gap-finder">[^<]+<\/a><\/nav>\n<p id="excerpt-handoff">/);
    assert.ok(html.indexOf('id="excerpt-demo"')>html.indexOf('</form>'));
    assert.ok(html.indexOf('id="excerpt-demo"')>html.indexOf('id="results"'));
    assert.equal(new URL(target).search,'');
    for (const [lc, code] of Object.entries(locales)) {
      assert.ok(html.includes('hreflang="'+code+'" href="https://ziontechgroup.com'+route(lc)+'"'));
      assert.ok(html.includes('href="'+route(lc)+'" lang="'+code+'"'));
    }
    distinctContract(html,locale,lang);
    const v=distinctContracts[locale];
    assert.throws(()=>distinctContract(html.replace(v.href,'https://ziontechgroup.com/ticket-triage-ai/'),locale,lang));
    assert.throws(()=>distinctContract(html.replace(v.note,'Ticket frequency'),locale,lang));
    assert.throws(()=>distinctContract(html.replace('id="triage-example-link"','data-id="triage-example-link"'),locale,lang));
    const f = fixture(html), {get} = f;
    assert.equal(get('checker').hidden,false);
    f.submit();
    const status = () => get('rows').children.map(row=>row.children[1].textContent);
    assert.deepEqual(status(),[f.labels.covered,f.labels.gap,f.labels.covered]);
    const defaultReport = get('count').textContent;
    assert.ok(defaultReport.includes('2')&&defaultReport.includes('3')&&defaultReport.includes('1'));
    assert.equal(get('results').childrenFocus,true);
    f.submit();
    assert.equal(get('count').textContent,defaultReport);
    get('topics').value='VPN setup\nVPN setup\nVPN setup\nVPN setup\nVPN setup\nPrinter offline';
    get('known').value='VPN setup';
    f.submit();
    assert.equal(get('rows').children.length,2);
    assert.deepEqual(status(),[f.labels.covered,f.labels.gap]);
    assert.equal(get('count').textContent,v.count.replace('{covered}','1').replace('{total}','2').replace('{gap}','1'));
    get('topics').value='VPN   Setup, VPN Setup\r\nNew topic, <em>sample</em>';
    get('known').value='vpn setup, Covered but not recurring';
    f.submit();
    assert.deepEqual(status(),[f.labels.covered,f.labels.gap,f.labels.gap]);
    assert.equal(get('rows').children[2].children[0].textContent,'<em>sample</em>');
    get('topics').value=' ';
    f.submit();
    assert.equal(get('notice').textContent,f.labels.missing);
    assert.equal(get('notice').hidden,false);
    assert.equal(get('results').hidden,true);
    get('topics').value=Array.from({length:51},(_,i)=>'Topic '+i).join('\n');
    f.submit();
    assert.equal(get('notice').textContent,f.labels.more);
    get('reset').fn.click();
    assert.equal(get('notice').hidden,true);
    assert.equal(get('results').hidden,true);
    assert.equal(get('rows').children.length,0);
    f.submit();
    assert.equal(get('count').textContent,defaultReport);
  });
}
test('the checker does not use the network, persist input, or render user HTML',()=>{
  assert.doesNotMatch(script,/\b(fetch|XMLHttpRequest|sendBeacon|localStorage|sessionStorage|indexedDB|innerHTML)\b/);
});
