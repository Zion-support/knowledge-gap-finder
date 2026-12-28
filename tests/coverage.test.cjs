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
