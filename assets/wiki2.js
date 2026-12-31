/* 새 문서 틀. 데이터는 기존 data/*.json을 그대로 쓰고, 손으로 다듬은 개요·관계 등만 data/articles.json에서 덧씌운다. */
{
const D = {}, S = { q: '' }, $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const FC = { '주인공': 'var(--f1)', '쿠스토디아': 'var(--f2)', '적대': 'var(--f3)', '마왕군': 'var(--f4)' };
const fc = f => FC[f] || 'var(--f0)';
/* 인물의 고유 색(people.json의 color). 글자가 올라가는 자리에서는 읽히도록 밝은 화면은 어둡게, 어두운 화면은 밝게 맞춘다 */
const lum = c => { const [r, g, b] = c.map(v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
const PC = {};
const pc = o => { if (!o?.color) return fc(o?.faction); return PC[o.color] ||= (() => { const c = [1, 3, 5].map(i => parseInt(o.color.slice(i, i + 2), 16)); let a = c, b = c; while (lum(a) > .18) a = a.map(v => v * .95); while (lum(b) < .26) b = b.map(v => v + (255 - v) * .08); const h = x => `rgb(${x.map(Math.round).join(' ')})`; return `light-dark(${h(a)},${h(b)})`; })(); };
const STATN = ['파워', '스피드', '사정거리', '지속력', '정밀동작성', '성장성'];
const PART = '으은는이가을를의에와과도로만님씨께한보까부처뿐서랑야여';
/* 이름이지만 보통 명사로도 쓰여 자동 연결하지 않는 말 */
const NOLINK = new Set(['용사', '마왕', '신', '선생', '선생님', '학장', '단테', '선대', '짐', '마신', '탑주', '대통령', '촌장', '군신', '성왕', '천사', '헌터', '재상', '근원', '바늘', '성배', '척력', '물건', '표면', '마커', '언니', '이상', '재생', '어머니', '화가', '성직자', '감옥', '메이드', '황제', '여황제', '부활', '합의', '철구', '비눗방울', '광자포', '마탑주', '감독관', '감시자', '성황', '왕녀', '총대장', '사냥꾼', '기사', '화살', '창조', '계승', '매혹', '텔레포트', '회귀', '부패', '블랙', '잡상인', '선배님', '궁극의 생명체', '시간의 의지', '중력의 의지', '부패의 의지', '그림자', '석화', '스캔', '신창', '눈사태', '블랙홀', '광륜']);
const han = c => /[가-힣]/.test(c || '');
const inScope = (o, a, n) => !o.at?.[a] || n == null || o.at[a].some(([f, t]) => n >= f && n <= t);
const names = o => [o.name, ...(o.aliases || [])];
/* 기술 이름: 한글(한자) 위에 외래어 이름을 작게 단다. ruby·hanja 칸이 있는 것만 */
const rb = o => { const n = esc(o.name || o.t), h = o.hanja ? `<span class="hj">(${o.hanja})</span>` : ''; return (o.ruby ? `<ruby>${n}<rt>${esc(o.ruby)}</rt></ruby>` : n) + (h && '<wbr>' + h); };

Promise.all(['threads', 'story', 'arcs', 'people', 'abilities', 'world', 'articles', 'nav', 'kinds', 'faces', 'aa'].map(f => fetch(`data/${f}.json?v=ee4b8432bc`).then(r => { if (!r.ok) throw new Error(f); return r.json().then(j => D[f] = j); })))
  .then(() => { prep(); route(); })
  .catch(e => { $('main').innerHTML = `<p class="empty">데이터를 불러오지 못했다 (${esc(e.message)}).</p>`; });

function prep() {
  D.people.forEach(p => { const f = D.faces[p.id]; if (f) { p.img ||= f; p.thumb ||= f; } });
  D.byP = Object.fromEntries(D.people.map(p => [p.id, p]));
  D.byA = Object.fromEntries(D.abilities.map(a => [a.id, a]));
  D.byT = Object.fromEntries(D.threads.map(t => [t.n, t]));
  D.names = new Map();
  const add = (o, k) => names(o).forEach(a => { if (a.length < 2 || NOLINK.has(a)) return; if (!D.names.has(a)) D.names.set(a, []); const L = D.names.get(a); if (!L.some(x => x.o === o)) L.push({ o, k }); });
  D.people.forEach(p => add(p, 'p')); D.abilities.forEach(a => add(a, 'a'));
  add({ id: 'demonkind', name: '마족' }, 'w'); add({ id: 'mugan', name: '무간' }, 'w'); add({ id: 'dragon-slayers', name: '용살창' }, 'w'); add({ id: 'dimension-gate', name: '차원문' }, 'w'); add({ id: 'outer-gods', name: '외신살' }, 'w'); /* 종족 문서도 본문에서 연결한다 */
  const keys = [...D.names.keys()].sort((a, b) => b.length - a.length).map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  D.rx = new RegExp(keys.join('|'), 'g');
  D.threads.forEach(t => { t.ft = t.done ? [t.title, t.headline, ...['plot', 'side', 'ifs', 'battles', 'setting', 'abilities', 'people'].flatMap(k => (t[k] || []).map(x => typeof x === 'string' ? x : [x.t, ...x.s].join(' ')))].join('\n') : ''; });
}
const arcOf = n => D.arcs.find(a => n >= a.from && n <= a.to);
const hasName = (t, a) => {
  /* 「토키사키」 안의 「키사키」처럼 다른 이름에 든 것은 세지 않는다 */
  if (a.length > 2) { for (let i = t.indexOf(a); i >= 0; i = t.indexOf(a, i + 1)) if (!han(a[0]) || !han(t[i - 1])) return true; return false; }
  for (let i = t.indexOf(a); i >= 0; i = t.indexOf(a, i + 1)) if (!han(t[i - 1]) && (!han(t[i + a.length]) || PART.includes(t[i + a.length]))) return true;
  return false;
};
/* 능력·물건은 본문 각주에 적은 어장도 등장 어장으로 센다 */
const cited = o => o._ct ||= new Set(o.kind ? [...(o.desc || '').matchAll(/\[(\d+)\]/g)].map(m => +m[1]) : []);
const appears = o => o._ap ||= D.threads.filter(t => t.done && (cited(o).has(t.n) || names(o).some(a => inScope(o, a, t.n) && hasName(t.ft, a)))).map(t => t.n);

/* ---------- 본문: 이름 자동 연결 + 어장 각주 ---------- */
const ref = n => { const [a, b] = String(n).split('~'); return `<a class="ref" href="#t-${a}" data-t="${a}${b ? '~' + b : ''}">[${n}]</a>`; };
/* seen은 문단 하나. 같은 이름은 문단마다 처음 한 번만 연결한다. */
function link(s, seen, self, n) {
  let out = '', last = 0; D.rx.lastIndex = 0;
  for (let m; (m = D.rx.exec(s));) {
    const a = m[0], i = m.index, e = i + a.length;
    const ok = !han(s[i - 1]) && !(/\d/.test(a[0]) && /\d/.test(s[i - 1] || '')) && (!han(s[e]) || PART.includes(s[e]) || a.length > 3);
    if (!ok || /^(한다|하[고며는지여자]|해|했|된다|되)/.test(s.slice(e))) continue;
    if (a === '빅토리아' && s.startsWith(' 제국', e)) continue; /* 나라 이름 */
    if (D.articles['p-' + self]?.alias?.includes(a)) continue; /* 이 인물이 쓰는 가명 */
    let c = D.names.get(a).filter(x => inScope(x.o, a, n));
    /* 여럿이 같은 이름을 쓰면 문서 제목이 그 이름인 쪽(인물 먼저)으로 정한다. */
    if (c.length > 1) { const q = c.filter(x => x.o.name === a); c = q.filter(x => x.k === 'p').length === 1 ? q.filter(x => x.k === 'p') : q.length ? q.slice(0, 1) : c; }
    if (c.length !== 1 || c[0].o.id === self || seen.has(c[0].o.id) || c[0].k === 'w' && location.hash === '#w-' + c[0].o.id) continue;
    seen.add(c[0].o.id);
    out += esc(s.slice(last, i)) + `<a href="#${c[0].k}-${c[0].o.id}">${c[0].o.ruby && a.startsWith(c[0].o.name) || c[0].o.ruby && a.length > c[0].o.ruby.length && a.includes(c[0].o.name) ? rb(c[0].o) : esc(a)}</a>`; last = e;
  }
  return out + esc(s.slice(last));
}
/* 「351어장에서」를 떼고 그 절이 끝나는 자리에 [351]을 단다. */
function sentence(q, seen, self, n0) {
  /* 「119어장 끝에」처럼 떼면 말이 안 되는 표현은 글을 그대로 두고 각주만 달지 않는다. */
  const rx = /(\d{1,3}(?:~\d{1,3})?)어장(?:에서(?:는)? | (끝|말|이후|무렵|후반|초|중|시점|IF|집회|기말|합반|후일담)?|(?=부터|까지))/g, bits = []; let last = 0, cur = null;
  for (let m; (m = rx.exec(q));) { const keep = m[2] || !m[0].endsWith(' '); bits.push([q.slice(last, m.index), cur]); cur = keep ? null : m[1]; last = keep ? m.index : rx.lastIndex; }
  bits.push([q.slice(last), cur]);
  return bits.map(([t, r]) => {
    if (!t) return '';
    const n = r ? parseInt(r) : n0, m = r && t.match(/^(.*?)([,.]?\s*)$/s);
    return r ? link(m[1], seen, self, n) + (m[2].startsWith('.') ? '.' + ref(r) + ' ' : ref(r) + m[2]) : link(t, seen, self, n);
  }).join('');
}
const quote = (x, id) => { const seen = new Set(); return `<blockquote class="q">${x.split('\n').map(l => `<p>${esc0(l.replace(/^>\s?/, ''), seen, id)}</p>`).join('')}</blockquote>`; }; /* 「> 」 줄 여러 개는 한 인용문. 말한 사람은 **이름** */
const para = (x, id) => x.startsWith('> ') ? quote(x, id) : x.startsWith('### ') ? `<h4 class="sub">${(p => p && p.id !== id ? `<a href="#p-${p.id}">${esc(p.name)}</a>` : esc(x.slice(4)))(D.people.find(p => p.name === x.slice(4)))}</h4>` : x.startsWith('- ') ? list(x.split('\n').map(l => l.replace(/^- /, '')), id) : `<p>${rich(x, id)}</p>`; /* 「### 」는 작은 제목, 「- 」는 목록 */
const rich = (s, self, n) => { const seen = new Set(); return esc0(s, seen, self, n); };
/* 꾸밈: ~~취소선~~, **굵게** */
const DECO = /(~~.+?~~|\*\*.+?\*\*)/;
const esc0 = (s, seen, self, n) => s.split(DECO).map(x => x.startsWith('~~') && x.length > 4 ? `<del>${esc1(x.slice(2, -2), seen, self, n)}</del>` : x.startsWith('**') && x.length > 4 ? `<b>${esc1(x.slice(2, -2), seen, self, n)}</b>` : esc1(x, seen, self, n)).join('');
/* 글 조각이 어느 어장 이야기인지는 바로 뒤 각주(없으면 앞 각주)로 정한다. 같은 이름을 쓰는 다른 인물을 가르는 데 쓴다. */
const esc1 = (s, seen, self, n) => { const b = s.split(/(\[\d{1,3}(?:~\d{1,3})?\])/), no = x => x && /^\[\d/.test(x) ? parseInt(x.slice(1)) : null; return b.map((x, i) => no(x) != null ? ref(x.slice(1, -1)) : link(x, seen, self, no(b[i + 1]) ?? no(b[i - 1]) ?? n)).join(''); };

/* 설명 글을 문장으로 나눠 부별로 묶는다. art.at: 번호 없는 문장이 속하는 어장, art.drop: 개요로 옮긴 문장 */
function story(o, art) {
  if (/\n\n|\[\d{1,3}\]/.test(o.desc)) { /* 새 형식: 빈 줄로 문단, 「## 」로 항목, [어장] 각주 */
    const R = { lead: [], parts: [], traits: null }; let c = R.lead;
    o.desc.split('\n\n').forEach(q => { if (!q.startsWith('## ')) return c.push(q); const h = q.slice(3); if (h === '특징') c = R.traits = []; else R.parts.push([{ name: h }, c = [], true]); });
    return R;
  }
  let d = o.desc; (art.fix || []).forEach(([a, b]) => d = d.replaceAll(a, b));
  const G = new Map(), lead = []; let cur = null;
  d.split(/(?<=[다짐함됨]\.) (?=\S)/).forEach(q => {
    if ((art.drop || []).some(x => q.startsWith(x))) return;
    const h = (art.at || []).find(([x]) => q.startsWith(x)), m = q.match(/(\d{1,3})(?:~\d{1,3})?어장/);
    if (h) cur = h[1]; else if (m) cur = +m[1];
    if (cur == null) { lead.push(q); return; }
    const a = arcOf(cur); if (!G.has(a)) G.set(a, []); G.get(a).push([q, cur]);
  });
  return { lead, parts: [...G].sort((x, y) => x[0].from - y[0].from) };
}
const skill = (k, id) => { const h = k.desc.split(/(?<=다\.) /).map((q, i, L) => sentence(q, L.seen ||= new Set(), id, k.first)).join(' '); return h.includes('class="ref"') || !k.first ? h : h + ref(k.first); };
/* 인물의 능력을 분류별 표로 묶는다. 바탕 능력(of)이 있는 기술은 그 아래 줄에 붙인다 */
const abilSec = (ab, p, id) => {
  const sk = p.skills || [], has = new Set(ab.map(a => a.id)), sub = k => k.of && has.has(k.of);
  const row = (n, f, d, c = '') => `<tr${c ? ` class="${c}"` : ''}><td>${n}</td><td>${f ? `<a href="#t-${f}">${f}어장</a>` : ''}</td><td>${d}</td></tr>`;
  const sr = (k, c) => row(`<b>${rb(k)}</b>`, k.first, rich(k.desc, id), c);
  const TY = a => a.type && a.kind === '마법' ? `<small>${esc(a.type)}</small>` : '';
  return KINDS.map(K => {
    const C = ab.filter(a => a.kind === K && a.common).map(a => `<div class="main-link">기술 전반은 <a href="#a-${a.id}">${esc(a.name)}</a> 문서에 있다.</div>`).join('');
    const A = ab.filter(a => a.kind === K && !a.common).sort((a, b) => (a.first || 0) - (b.first || 0)), S = sk.filter(k => !sub(k) && k.kind === K);
    const N = (p.abn || []).filter(x => x.kind === K).map(x => para(x.t, id)).join('');
    if (!A.length && !S.length) return N || C ? [K, C + N] : null;
    return [K, C + `<div class="scroll"><table class="pab"><thead><tr><th>이름</th><th>첫 등장</th><th>설명</th></tr></thead><tbody>${A.map(a => row(`<a href="#a-${a.id}">${rb(a)}</a>${TY(a)}`, a.user === id ? a.first : 0, rich(artOf('a-' + a.id).short || a.desc.split('\n\n')[0], id)) + sk.filter(k => k.of === a.id).map(k => sr(k, 'of')).join('')).join('')}${S.map(k => sr(k)).join('')}</tbody></table></div>` + N];
  }).filter(Boolean);
};
const paras = (L, self) => { const o = []; for (let i = 0; i < L.length;) { let k = i, len = 0; while (k < L.length && (len < 260 || k - i < 2)) len += L[k++][0].length; if (L.length - k === 1) k++; const seen = new Set(); o.push(`<p>${L.slice(i, k).map(([q, n]) => sentence(q, seen, self, n)).join(' ')}</p>`); i = k; } return o.join(''); };

/* ---------- 틀 ---------- */
/* S: [제목, 본문, 하위[], {closed}] */
function article(S) {
  const vis = S.filter(Boolean);
  const toc = `<nav class="toc2" id="toc" aria-label="목차"><b>목차</b><ol>${vis.map(([t, , sub], i) => `<li><a class="n" href="#" data-j="s${i + 1}">${i + 1}.</a><a class="tt" href="#" data-j="s${i + 1}">${esc(t)}</a>${sub?.length ? `<ol>${sub.map(([u], k) => `<li><a class="n" href="#" data-j="s${i + 1}-${k + 1}">${i + 1}.${k + 1}.</a><a class="tt" href="#" data-j="s${i + 1}-${k + 1}">${esc(u)}</a></li>`).join('')}</ol>` : ''}</li>`).join('')}</ol></nav>`;
  const sec = (id, no, t, body, lv, closed) => `<details class="sec" id="${id}" ${closed ? '' : 'open'}><summary><h${lv}><a href="#" data-j="toc">${no}</a> ${esc(t)}</h${lv}></summary>${body}</details>`;
  return toc + vis.map(([t, body, sub, o], i) => sec(`s${i + 1}`, `${i + 1}.`, t, (body || '') + (sub || []).map(([u, b], k) => sec(`s${i + 1}-${k + 1}`, `${i + 1}.${k + 1}.`, u, b, 3)).join(''), 2, o?.closed)).join('');
}
const short = p => p.name.replace(/\((대체역사|네트워크)\)$/, '');
const mono = p => p.thumb ? `<span class="mono pic" style="--fc:${pc(p)}"><img src="${esc(p.thumb)}" alt=""></span>` : `<span class="mono" style="--fc:${pc(p)}" aria-hidden="true">${esc(p.name[0])}</span>`;
/* 분류 틀. 묶음은 data/nav.json에서 정한다. 「id:설명」의 설명은 이름 아래에 작게 나온다. */
const navHtml = (name, color, groups, me, count) => `<details class="navbox" style="--fc:var(--${color})"><summary>${esc(name)} <small>${count}</small></summary><div class="navt">${groups.map(([g, L]) => `<div class="navr"><b>${typeof g === 'string' ? esc(g) : `<a href="#${g.h}">${esc(g.t)}</a>`}</b><div>${L.map(x => x.id === me ? `<span class="me">${esc(x.t)}${x.n ? `<small>${esc(x.n)}</small>` : ''}</span>` : `<a class="${x.gone ? 'gone' : ''}" href="#${x.h}">${esc(x.t)}${x.n ? `<small>${esc(x.n)}</small>` : ''}</a>`).join('')}</div></div>`).join('')}</div></details>`;
const navOf = id => D.nav.boxes.filter(b => b.groups.some(([, m]) => m.some(k => k.split(':')[0] === id)));
const personNav = id => {
  const B = navOf(id), h = b => navHtml(b.name, b.color, b.groups.map(([g, m]) => [g, m.map(k => { const [i, n] = k.split(':'), p = D.byP[i]; return { id: i, h: 'p-' + i, t: p.name, n: n?.replace(/_/g, ' '), gone: p.status === '사망' }; })]), id, new Set(b.groups.flatMap(([, m]) => m.map(k => k.split(':')[0]))).size + '명');
  return B.slice(0, 3).map(h).join('') + (B.length > 3 ? `<details class="navmore"><summary>관련 분류 ${B.length - 3}개 더 보기</summary>${B.slice(3).map(h).join('')}</details>` : '');
};
/* 잠깐 들른 곳은 소속 칸에 적지 않는다. 다른 소속이 하나도 없을 때만 적는다 */
const VISIT = ['아노르 론도행 열차'];
const homeOf = id => { const B = navOf(id), H = B.filter(b => !VISIT.includes(b.groups.find(([, m]) => m.some(k => k.split(':')[0] === id))[0])); return H.length ? H : B; };
const placeOf = id => homeOf(id).filter((b, i) => i < 4 || b.name === '외전 성배전쟁').map(b => { const [g, m] = b.groups.find(([, m]) => m.some(k => k.split(':')[0] === id)), n = m.find(k => k.split(':')[0] === id).split(':')[1]; return `${esc(b.name)}<small class="pl">${esc((n || g).replace(/_/g, ' '))}</small>`; }).join('');
/* 공통 기술(common: 파문·회전·파장)은 누구 한 사람의 것이 아니다. 문서에는 사용자별 상자와 기술 목록을 붙이고, 인물 상자에서는 「익힌 기술」 줄에 모은다 */
const techOf = K => [...D.abilities.filter(x => x.kind === K && !x.common).map(x => ({ t: x.name, ruby: x.ruby, hanja: x.hanja, h: 'a-' + x.id, id: x.id, u: [...new Set([x.user, ...(x.also || [])])].filter(i => D.byP[i]), first: x.first, d: x.desc.split('\n\n')[0] })), ...D.people.flatMap(p => (p.skills || []).filter(k => k.kind === K).map(k => ({ t: k.name, ruby: k.ruby, hanja: k.hanja, h: 'p-' + p.id, u: [p.id], first: k.first, d: k.desc })))].sort((x, y) => (x.first || 0) - (y.first || 0));
/* rows: 맨 위에 올릴 사용자와 덧붙일 능력 문서, minor: 고유 기술이 있어도 「그 밖의 사용자」에 둘 인물 */
const commonNav = a => {
  const T = techOf(a.kind), us = [...new Set([...Object.keys(a.rows || {}), ...T.flatMap(x => x.u), ...(a.also || [])])], G = [], rest = [];
  us.forEach(i => { const L = a.minor?.includes(i) ? [] : [...(a.rows?.[i] || []).map(k => ({ t: D.byA[k].name, h: 'a-' + k, id: k })), ...T.filter(x => x.u[0] === i)]; L.length ? G.push([{ t: D.byP[i].name, h: 'p-' + i }, L.map(x => ({ id: x.id || x.t, h: x.h, t: x.t }))]) : rest.push({ id: i, h: 'p-' + i, t: D.byP[i].name }); });
  if (rest.length) G.push(['그 밖의 사용자', rest]);
  return navHtml(a.name + ' 사용자와 기술', 'f0', G, a.id, us.length + '명');
};
/* 능력 문서와 인물 문서 맨 위에 함께 쓴다. 인물 문서에서는 { user: id }만 넘긴다 */
const abilNav = a => {
  if (a.common) return commonNav(a);
  /* 사용자가 여럿이면 한 명에 한 상자씩. 첫 사람만 펼쳐 둔다 */
  if (a.id && D.byP[a.user] && a.also?.length) return usersOf(a).map((i, n) => heroNav({ ...a, user: i }, !n, 1)).join('');
  return heroNav(a, true, a.id ? 2 : 1);
};
const usersOf = a => [...new Set([a.user, ...(a.also || [])])].filter(i => D.byP[i]);
const heroNav = (a, open, min) => {
  const u = D.byP[a.user], L = D.abilities.filter(x => u ? x.user === a.user || x.also?.includes(a.user) : a.type === '보조마법' ? x.type === a.type : !x.user && !x.common && x.kind === a.kind && x.type !== '보조마법'); if (L.length < min) return '';
  const K = ['스탠드', '마법', '기적', '파문', '회전', '파장', '기타 기술', '탤런트', '물건'], it = x => ({ id: x.id, h: 'a-' + x.id, t: x.name, ruby: x.ruby, hanja: x.hanja });
  const G = [...K.map(k => [k, L.filter(x => x.kind === k && !x.common).map(it)]), ['익힌 기술', L.filter(x => x.common).map(it)]].filter(x => x[1].length), me = a.id;
  if (!u) return navHtml(a.type === '보조마법' ? a.type : '그 밖의 ' + a.kind, 'f0', G, me, L.length + '개');
  /* 인물 한 명의 문서 묶음: 이름을 크게 단 어두운 상자. 작중 행적을 따로 뗀 인물은 「문서」 줄도 나온다 */
  if (artOf('p-' + u.id).parts) G.unshift(['문서', [{ id: '', h: 'p-' + u.id, t: '본문' }, { id: 'history', h: `p-${u.id}/history`, t: '작중 행적' }]]);
  return `<details class="hero${u.img ? ' pic' : ''}"${open ? ' open' : ''} style="--fc:${u.color || fc(u.faction)}"><summary>${me || a.hist ? `<a href="#p-${u.id}">${esc(u.name)}</a>` : `<span>${esc(u.name)}</span>`}</summary><div class="hg">${G.map(([g, X]) => `<div class="hr"><b>${esc(g)}</b><div>${X.map(x => x.id && x.id === (a.hist ? 'history' : me) || !x.id && !me && !a.hist ? `<span class="me">${rb(x)}</span>` : `<a href="#${x.h}">${rb(x)}</a>`).join('')}</div></div>`).join('')}</div>${u.img ? `<img class="hf${u.imgSource ? ' aa' : ''}" src="${esc(encodeURI(u.img))}" alt="">` : ''}</details>`;
};
/* AA: data/aa.json의 글을 정보 상자 너비에 맞게 줄여 그림처럼 보여 준다. 누르면 원래 크기로 뜬다 */
/* 따로 넣은 AA가 없으면 같은 인물(「이름(대체역사)」 등)의 AA를 같이 쓴다. 「@same:문서」는 그 문서와 같게, 「@none」은 비워 둔다 */
const aaBase = o => o.name.replace(/\(.*\)$/, ''), aaTwin = key => { const L = key[0] === 'p' ? D.people : D.abilities.filter(a => a.kind === '스탠드'), o = L.find(x => x.id === key.slice(2)), T = o ? L.filter(x => aaBase(x) === aaBase(o)) : [], r = T.find(x => x.name === aaBase(x)); return r && r !== o ? key[0] + '-' + r.id : ''; };
const aaRaw = k => { const v = D.aa[k] || ''; return v.startsWith('@as:') ? v.slice(v.indexOf('\n') + 1) : v[0] === '@' ? '' : v; };
const aaOf = key => { const v = D.aa[key]; return v === '@none' ? '' : aaRaw(key) || aaRaw(v ? v.slice(6) : aaTwin(key)); };
/* 가명이나 변장처럼 모습이 여럿이면 「문서--번호」에 「@as:이름」을 첫 줄로 달아 두고 단추로 바꿔 본다 */
const aaPic = (key, name) => {
  const L = [[key, name], ...Object.keys(D.aa).filter(k => k.startsWith(key + '--')).sort((a, b) => a.split('--')[1] - b.split('--')[1]).map(k => [k, D.aa[k].slice(4, D.aa[k].indexOf('\n'))])].filter(x => aaOf(x[0]));
  return L.length ? (L.length > 1 ? `<div class="aat">${L.map(([k, t], i) => `<button type="button" data-aat="${k}" aria-pressed="${!i}">${esc(t)}</button>`).join('')}</div>` : '') + `<button type="button" class="aav" data-aa="${L[0][0]}" aria-label="${esc(name)} AA 크게 보기"><pre class="aa" aria-hidden="true">${esc(aaOf(L[0][0]))}</pre></button>` : '';
};
document.addEventListener('click', e => { const b = e.target.closest('[data-aat]'); if (!b) return; const v = b.closest('.pic').querySelector('.aav'); b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); v.dataset.aa = b.dataset.aat; v.firstChild.textContent = aaOf(b.dataset.aat); aaFit(); });
const aaCtx = document.createElement('canvas').getContext('2d');
const aaFit = async () => {
  if (!document.querySelector('.aav')) return;
  await Promise.all(['あ', '가'].map(c => document.fonts.load('15px AAFont', c))).catch(() => {});
  document.querySelectorAll('.aav').forEach(b => {
    const e = b.firstChild; aaCtx.font = '15px AAFont, HeadKasen, Saitamaar, sans-serif';
    const off = Math.min(...e.textContent.split('\n').filter(l => l.trim()).map(l => aaCtx.measureText(l.match(/^\s*/)[0]).width)) || 0;
    const w = e.offsetWidth - off, h = e.offsetHeight, k = Math.min(1, b.clientWidth / w, 480 / h);
    e.style.transform = `translateX(${(b.clientWidth - w * k) / 2}px) scale(${k}) translateX(${-off}px)`; b.style.height = Math.ceil(h * k) + 'px';
  });
};
document.addEventListener('wiki:draw', aaFit); addEventListener('resize', aaFit);
document.addEventListener('click', e => {
  const b = e.target.closest('.aav'); if (!b) return;
  const d = document.createElement('dialog'); d.className = 'aad'; d.innerHTML = '<button type="button" class="aax">닫기</button><div class="aas" tabindex="0"><pre class="aa"></pre></div>';
  d.querySelector('pre').textContent = aaOf(b.dataset.aa); d.addEventListener('click', x => { if (x.target === d || x.target.closest('.aax')) d.close(); }); d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
});
const box = (col, h, sub, pic, rows, aa) => `<aside class="box" style="--fc:${col}"><div class="hd"><h2>${h.name ? rb(h) : esc(h)}</h2>${sub ? `<p>${esc(sub)}</p>` : ''}</div>${aa ? `<div class="pic haa">${aa}</div>` : ''}${pic ? `<div class="pic">${pic}</div>` : ''}<dl>${rows.filter(r => r && r[1]).map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl></aside>`;
/* fix: 같은 이름이 여럿이라 자동 연결이 틀리는 칸. {칸에 적힌 말: 문서 id 또는 [[말, 문서 id], …]} */
const fixed = (c, self, fix) => c.split(', ').map(x => { const v = fix[x]; return !v ? rich(x, self) : (Array.isArray(v) ? v : [[x, v]]).map(([t, id]) => id ? `<a href="#p-${id}">${esc(t)}</a>` : esc(t)).join(''); }).join(', ');
const table = (head, rows, self, fix) => `<div class="scroll"><table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${fix ? fixed(c, self, fix) : rich(c, self)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const list = (L, self) => `<ul class="items">${L.map(x => `<li>${rich(x, self)}</li>`).join('')}</ul>`;
function apSec(o) {
  const A = appears(o), g = D.arcs.map(a => [a, A.filter(n => n >= a.from && n <= a.to)]).filter(x => x[1].length);
  return ['등장 어장', `<dl class="apg">${g.map(([a, L]) => `<dt>${esc(a.name)}</dt><dd>${L.map(n => `<a href="#t-${n}" data-t="${n}">${n}</a>`).join('')}</dd>`).join('')}</dl>`, null, { closed: true }];
}
/* 수치: 스탠드 능력치, 본인의 수치, 다른 인물과 주고받은 수치 */
function statSec(p) {
  const num = v => { const m = String(v).match(/^\d{1,3}$/); return m && +m[0] <= 100 ? `<span class="bar"><i style="width:${m[0]}%"></i></span>` : ''; };
  const row = (k, v, at) => { const [, a, n] = k.match(/^(.*?)(?:\(([^()]*)\))?$/); return `<tr><td>${esc(a)}${n ? `<small>${esc(n)}</small>` : ''}</td><td class="num"><b>${esc(v)}</b>${num(v)}</td><td>${ref(at)}</td></tr>`; };
  const tb = (h, R) => `<div class="scroll"><table class="st"><thead><tr><th>${h}</th><th>수치</th><th>시점</th></tr></thead><tbody>${R.join('')}</tbody></table></div>`;
  const by = (a, b) => a.at - b.at, sub = [];
  const A = D.abilities.filter(a => a.user === p.id && a.stats);
  if (A.length) sub.push(['스탠드 능력치', table(['스탠드', ...STATN], A.flatMap(a => { const h = artOf('a-' + a.id).stats; return h ? h.map(([t, ...s]) => [`${a.name}(${t})`, ...s]) : [[a.name, ...a.stats]]; }), p.id)]);
  if (p.stats?.length) sub.push(['본인', tb('항목', [...p.stats].sort(by).map(s => row(s.k, s.v, s.at)))]);
  const nm = x => x.replace(/\(.*\)$/, '').trim(), me = names(p).map(nm);
  const out = (p.rel || []).map(r => ({ ...r, t: `${nm(r.to)}에 대한 ${r.k}` }));
  const inn = D.people.filter(q => q !== p).flatMap(q => (q.rel || []).filter(r => me.includes(nm(r.to)) && inScope(p, nm(r.to), r.at)).map(r => ({ ...r, t: `${q.name}의 ${r.k}` })));
  if (out.length + inn.length) sub.push(['다른 인물과의 수치', tb('항목', [...out, ...inn].sort(by).map(r => row(r.t, r.v, r.at)))]);
  return sub.length ? ['수치', '', sub] : null;
}
function radar(st) {
  const v = st.map(x => ({ A: 5, B: 4, C: 3, D: 2, E: 1 }[x] ?? 0)), c = 130, r = 88, pt = (i, k) => { const a = -Math.PI / 2 + i * Math.PI / 3; return [c + Math.cos(a) * r * k, c + Math.sin(a) * r * k]; };
  return `<svg class="radar" viewBox="0 0 260 260" role="img" aria-label="${STATN.map((n, i) => n + ' ' + st[i]).join(', ')}">${[1, .6, .2].map(k => `<polygon points="${STATN.map((_, i) => pt(i, k).join()).join(' ')}" fill="none" stroke="var(--line)"/>`).join('')}<polygon points="${v.map((x, i) => pt(i, x / 5).join()).join(' ')}" fill="color-mix(in srgb,var(--fc) 35%,transparent)" stroke="var(--fc)" stroke-width="2.5"/>${STATN.map((n, i) => { const [x, y] = pt(i, 1.22); return `<text x="${x}" y="${y}" text-anchor="middle" dominant-baseline="middle">${n} ${st[i]}</text>`; }).join('')}</svg>`;
}
const crumb = (...a) => `<div class="crumb">${a.join(' › ')}</div>`;
const artOf = k => D.articles[k] || {};
const see = L => L?.length ? `<div class="see">${L.map(([t, h, l]) => `<p>${esc(t)} <a href="#${h}">${esc(l)}</a> 문서로.</p>`).join('')}</div>` : '';
const twins = p => { const b = p.name.replace(/\(.*\)$/, ''); return D.people.filter(q => q !== p && q.name.replace(/\(.*\)$/, '') === b).map(q => ['이름이 같은 다른 인물은', 'p-' + q.id, q.name]); };

const TYPES = { '기타 기술': ['고유한 능력', '권능', '검술·무술', '흡혈귀·어둠의 일족의 기술', '시술', '정신과 네트워크', '성배전쟁(외전)'], '물건': ['일레이나의 마도구', '마도구와 장치', '유해와 유물', '무기', '약과 치료 도구', '그 밖의 물건'] };
const KINDS = ['스탠드', '마법', '기적', '파문', '회전', '파장', '기타 기술', '탤런트', '물건'];
/* 목차 없이 제목만 나누는 틀(대문, 목록) */
const plain = L => L.map(([t, b]) => `<section class="ps"><h2>${esc(t)}</h2>${b}</section>`).join('');
const arcName = a => a.name + (a.title ? ' ' + a.title : '');
const partOf = n => D.story.find(p => n >= p.from && n <= p.to);
const arcTable = () => `<div class="scroll"><table class="arcs"><thead><tr><th>부</th><th>제목</th><th>어장</th></tr></thead><tbody>${D.story.map(a => `<tr><td><a href="#${a.id}">${esc(a.name)}</a></td><td>${esc(a.title)}</td><td>${a.from}~${a.to}</td></tr>`).join('')}</tbody></table></div>`;
const partTabs = me => `<nav class="ptabs" aria-label="부 고르기">${D.story.map(a => `<a href="#${a.id}"${a.id === me ? ' aria-current="page"' : ''}>${esc(a.name)}</a>`).join('')}</nav>`;
/* 줄거리 글. 묶음(data/story.json) 하나를 펼칠 때 그린다. 어장 번호는 문단 끝 각주로만 남긴다. */
const SKIPS = /^(본편과 별개의 (이야기|소재)이다|외전은 본편 시간선과 별개의 이야기다|외전의 인물과 사건은 본편에 반영되지 않는다|.*(별개의 가정(이다|이며 정사가 아니다)))\.?$/;
const chop = t => { const L = t.split(/(?<=[다음함됨]\.) (?=\S)/), o = []; for (let i = 0; i < L.length;) { let k = i, n = 0; while (k < L.length && (n < 150 || k === i)) n += L[k++].length; if (L.length - k === 1 && L[k].length < 60) k++; o.push(L.slice(i, k).join(' ')); i = k; } return o; };
function episode(t) {
  const items = L => (L || []).filter(x => !SKIPS.test(typeof x === 'string' ? x : '')).map(x => {
    const ti = typeof x !== 'string' && x.s.length && x.t.length <= 60, B = (typeof x === 'string' ? [x] : ti ? x.s : [x.t, ...x.s]).flatMap(chop);
    return (ti ? `<h4>${esc(x.t.replace(/\.$/, ''))}</h4>` : '') + B.map((q, i) => `<p>${rich(q, null, t.n)}${i === B.length - 1 ? ref(t.n) : ''}</p>`).join('');
  }).join('');
  const P = items(t.plot), X = items([...(t.side || []), ...(t.ifs || [])]);
  return `<div class="ep" id="t${t.n}">${document.documentElement.classList.contains('can-edit') ? `<button type="button" class="edb" data-ed="t-${t.n}">${t.n}어장 편집</button>` : ''}${P || (X ? '' : `<p>${rich(t.headline, null, t.n)}${ref(t.n)}</p>`)}${X ? (P ? `<details class="sub"><summary>외전·IF</summary><div class="in">${X}</div></details>` : X) : ''}</div>`;
}
function groupHtml(a, b) {
  const T = D.threads.filter(t => t.n >= a && t.n <= b), li = k => T.flatMap(t => (t[k] || []).filter(x => !SKIPS.test(typeof x === 'string' ? x : '')).map(x => `<li>${typeof x === 'string' ? rich(x, null, t.n) + ref(t.n) : rich(x.t, null, t.n) + ref(t.n) + (x.s.length ? `<ul>${x.s.map(y => `<li>${rich(y, null, t.n)}</li>`).join('')}</ul>` : '')}</li>`)).join('');
  const sub = (h, x) => x ? `<h4>${h}</h4><ul class="items">${x}</ul>` : '', P = D.people.filter(o => appears(o).some(n => n >= a && n <= b));
  const more = sub('밝혀진 설정', li('setting')) + sub('전투', li('battles')) + sub('스탠드·능력', li('abilities')) + (P.length ? `<h4>등장인물</h4><div class="names">${P.map(o => `<a href="#p-${o.id}">${esc(o.name)}</a>`).join('')}</div>` : '');
  return T.map(episode).join('') + `<details class="sub"><summary>설정·능력·등장인물</summary><div class="in">${more}<h4>원문</h4><p class="src">${T.map(t => `<a href="${esc(t.url)}" target="_blank" rel="noopener">${t.n}어장</a>`).join(' ')}</p></div></details>`;
}
const fill = d => { const b = d.querySelector('.gb'); if (b && !b.firstChild) { const [x, y] = d.dataset.g.split('-').map(Number); b.innerHTML = groupHtml(x, y); } };
document.addEventListener('toggle', e => { if (e.target.dataset?.g && e.target.open) fill(e.target); }, true);
function toThread(n) {
  const d = [...document.querySelectorAll('[data-g]')].find(x => { const [a, b] = x.dataset.g.split('-').map(Number); return n >= a && n <= b; }); if (!d) return;
  fill(d); for (let x = d; x; x = x.parentElement) if (x.tagName === 'DETAILS') x.open = true;
  const t = $('t' + n); document.querySelectorAll('.ep.on').forEach(x => x.classList.remove('on')); t.classList.add('on'); t.scrollIntoView();
}
const peopleBox = (b, me, open) => { const h = navHtml(b.name, b.color, b.groups.map(([g, m]) => [g, m.map(k => { const [i, n] = k.split(':'), p = D.byP[i]; return { id: i, h: 'p-' + i, t: p.name, n: n?.replace(/_/g, ' '), gone: p.status === '사망' }; })]), me, new Set(b.groups.flatMap(([, m]) => m.map(k => k.split(':')[0]))).size + '명'); return open ? h.replace('<details', '<details open') : h; };
const worldNav = (me, open) => { const h = navHtml('세계관', 'f0', D.nav.world.map(([g, m]) => [g, m.map(i => ({ id: i, h: 'w-' + i, t: D.world.find(x => x.id === i).title }))]), me, D.world.length + '개 문서'); return open ? h.replace('<details', '<details open') : h; };
const kindNav = () => `<div class="wcards">${KINDS.map(k => [k, D.abilities.filter(a => a.kind === k).length]).filter(x => x[1]).map(([k, n]) => `<a href="#abilities/${encodeURIComponent(k)}"><b>${esc(k)}</b><span>${n}개</span></a>`).join('')}</div>`;

const V = {
  home() {
    const N = D.nav.boxes, main = N.find(b => b.name === '키라 일행'), boss = N.find(b => b.name === '각 부의 보스들');
    return `<h1 class="title">키라용사 위키</h1><p class="lead">일기노스의 참치 앵커판 AA 연재 「[죠죠/AA/다이스] 용사파티의 마지막 멤버는! 「키라 요시카게」다!」, 줄여서 「키라용사」의 팬 위키.</p>
    <div class="see"><p>문서 ${(D.people.length + D.abilities.length + D.world.length + D.threads.length).toLocaleString()}개: <a href="#people">등장인물</a> ${D.people.length}명, <a href="#abilities">스탠드·능력</a> ${D.abilities.length}개, <a href="#world">세계관</a> ${D.world.length}쪽, 줄거리 ${D.threads.length}어장</p></div><article class="art">` + plain([
      ['줄거리', arcTable()],
      ['주인공 일행', peopleBox(main, null, true)],
      ['각 부의 보스들', peopleBox(boss) + '<p><a href="#w-bosses">누구와 어떻게 싸웠는지 보기</a></p>'],
      ['세력과 소속', N.filter(b => b !== main && b !== boss).slice(0, 8).map(b => peopleBox(b)).join('') + '<p><a href="#people">등장인물 전체 보기</a></p>'],
      ['세계관', worldNav(null, true)],
      ['스탠드·능력', kindNav()]]) + '</article>';
  },
  part(id) {
    const a = D.story.find(x => x.id === id), k = D.story.indexOf(a); if (!a) return V.none();
    const g = ([x, y, t]) => `<details class="grp" data-g="${x}-${y}"><summary><b>${esc(t)}</b><small>${x === y ? x : x + '~' + y}어장</small></summary><div class="gb"></div></details>`;
    const body = a.ch.length > 1 ? article(a.ch.map(([t, L]) => [t, L.map(g).join('')])) : a.ch[0][1].map(g).join('');
    const pg = (o, l) => o ? `<a href="#${o.id}">${l(o)}</a>` : '<span></span>';
    return crumb('<a href="#home">대문</a>', '<a href="#story">줄거리</a>') + `<h1 class="title">${esc(arcName(a))}</h1><p class="lead">${a.from}~${a.to}어장</p>${partTabs(id)}<p class="allb"><button type="button" data-all="1">모두 펼치기</button><button type="button" data-all="">모두 접기</button></p><article class="art story" data-part="${id}">${body}</article><nav class="pager" aria-label="앞뒤 부">${pg(D.story[k - 1], o => '← ' + esc(o.name))}${pg(D.story[k + 1], o => esc(o.name) + ' →')}</nav>`;
  },
  story: () => crumb('<a href="#home">대문</a>') + `<h1 class="title">줄거리</h1><article class="art">${arcTable()}<p><a href="#w-bosses">각 부의 보스들</a> · <a href="#sidestories">외전·IF 모아 보기</a></p></article>`,
  people() {
    const CH = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', key = n => { const c = n.charCodeAt(0) - 0xAC00; return c < 0 || c > 11171 ? '기타' : ({ 'ㄲ': 'ㄱ', 'ㄸ': 'ㄷ', 'ㅃ': 'ㅂ', 'ㅆ': 'ㅅ', 'ㅉ': 'ㅈ' }[CH[Math.floor(c / 588)]] || CH[Math.floor(c / 588)]); };
    const G = new Map(); [...D.people].sort((a, b) => a.name.localeCompare(b.name, 'ko')).forEach(p => { const k = key(p.name); if (!G.has(k)) G.set(k, []); G.get(k).push(p); });
    return crumb('<a href="#home">대문</a>') + `<h1 class="title">등장인물</h1><p class="lead">${D.people.length}명. 흐린 이름은 사망한 인물이다.</p><article class="art">${plain([
      ['소속별', D.nav.boxes.map((b, i) => peopleBox(b, null, !i)).join('')],
      ['가나다순', `<div class="navt idx">${[...G].map(([k, L]) => `<div class="navr"><b>${k}</b><div>${L.map(p => `<a class="${p.status === '사망' ? 'gone' : ''}" href="#p-${p.id}">${esc(p.name)}</a>`).join('')}</div></div>`).join('')}</div>`]])}</article>`;
  },
  abilities() {
    const line = a => (artOf('a-' + a.id).short || a.desc.split(/(?<=다\.)(?:\[\d+\])? |\n|(?<=[^다\d]\.) /)[0]).replace(/\[\d+\]/g, '');
    const tb = L => `<div class="scroll"><table class="ab"><thead><tr><th>이름</th><th>사용자</th><th>설명</th></tr></thead><tbody>${L.map(a => { const u = D.byP[a.user]; return `<tr><td><a href="#a-${a.id}">${rb(a)}</a></td><td>${u ? usersOf(a).slice(0, 3).map(i => `<a href="#p-${i}">${esc(D.byP[i].name)}</a>`).join(', ') + (usersOf(a).length > 3 ? ' 등' : '') : a.also ? a.also.slice(0, 3).map(i => `<a href="#p-${i}">${esc(D.byP[i].name)}</a>`).join(', ') + (a.also.length > 3 ? ' 등' : '') : esc(a.userText || '')}</td><td>${esc(line(a))}</td></tr>`; }).join('')}</tbody></table></div>`;
    const of = k => D.abilities.filter(a => a.kind === k).sort((a, b) => (a.first || 0) - (b.first || 0));
    const info = k => { const i = D.kinds.find(x => x.name === k); return i ? `<p>${rich(i.summary)}</p>` : ''; };
    return crumb('<a href="#home">대문</a>') + `<h1 class="title">스탠드·능력</h1><p class="lead">${D.abilities.length}개. 첫 등장 순서로 적었다.</p><article class="art">${article(KINDS.map(k => { const L = of(k); if (!L.length) return null; return k === '스탠드' ? [k, info(k), [['원작 스탠드', tb(L.filter(a => a.orig))], ['오리지널 스탠드', tb(L.filter(a => !a.orig))]]] : k === '마법' ? [k, info(k) + '<p><a href="#w-magic">마법 문서에서 자세히 보기</a></p>', ['고유마법', '보조마법'].map(t => [t, tb(L.filter(a => a.type === t))])] : k === '기타 기술' || k === '물건' ? [k, info(k), TYPES[k].map(t => [t, tb(L.filter(a => a.type === t))])] : [k, info(k) + tb(L)]; }))}</article>`;
  },
  worlds: () => crumb('<a href="#home">대문</a>') + `<h1 class="title">세계관</h1><article class="art">${plain(D.nav.world.map(([g, m]) => [g, `<div class="wcards">${m.map(i => D.world.find(x => x.id === i)).map(w => `<a href="#w-${w.id}"><b>${esc(w.title)}</b><span>${esc(w.summary.replace(/\[\d+\]/g, ''))}</span></a>`).join('')}</div>`]))}</article>`,
  sidestories() {
    const part = k => D.threads.flatMap(t => (t[k] || []).map(x => { const o = typeof x === 'string' ? { t: x, s: [] } : x; return `<details class="sub"><summary>${esc(o.t)} <span>${t.n}어장</span></summary><div class="in"><ul class="items">${(o.s.length ? o.s : [o.t]).map(y => `<li>${rich(y, null, t.n)}</li>`).join('')}</ul><a href="#t-${t.n}">줄거리에서 보기</a></div></details>`; })).join('');
    return crumb('<a href="#home">대문</a>', '<a href="#story">줄거리</a>') + `<h1 class="title">외전·IF</h1><p class="lead">본편과 따로 진행된 외전과, 본편과 다른 가정을 그린 IF.</p><article class="art">${article([['외전', part('side')], ['IF', part('ifs')]])}</article>`;
  },
  search() {
    const q = S.q; if (!q) return '<h1 class="title">검색</h1><p class="lead">위 검색창에 인물, 스탠드, 사건, 어장 번호를 적는다.</p>';
    if (!/[\p{L}\p{N}]/u.test(q)) return `<h1 class="title">「${esc(q)}」 검색 결과</h1><p class="lead">0건. 검색 결과가 없다.</p>`;
    /* 띄어쓰기·가운뎃점·대소문자는 무시하고 찾는다. 이름이 가까운 문서를 맨 위에, 나머지는 많이 나온 순서로 놓는다 */
    const flat = s => String(s).toLowerCase().replace(/[\s·・.,:'"「」『』()\-]/g, ''), fq = flat(q) || q.toLowerCase();
    const re = w => [...flat(w) || w].map(c => c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('[\\s·・.,:\\-]*');
    const words = [...new Set(q.split(/\s+/).filter(w => flat(w)))], rq = re(q), rw = words.length ? words.map(re) : [rq];
    const all = new RegExp([...new Set([rq, ...rw])].sort((a, b) => b.length - a.length).join('|'), 'gi');
    /* 낱말 앞머리에서 맞은 것만 제대로 센다. 「렌」을 찾을 때 「프리렌」이 앞서지 않게 */
    const cnt = (s, r) => { let n = 0; for (const m of s.matchAll(new RegExp(r, 'gi'))) n += han(s[m.index - 1]) && han(m[0][0]) ? .01 : 1; return n; };
    const score = s => { const a = cnt(s, rq); if (rw.length < 2) return a; const b = rw.map(r => cnt(s, r)); return a * 5 + (b.every(Boolean) ? Math.min(...b) : 0); };
    const mark = s => { let o = '', l = 0; for (const m of s.matchAll(all)) { o += esc(s.slice(l, m.index)) + `<mark>${esc(m[0])}</mark>`; l = m.index + m[0].length; } return o + esc(s.slice(l)); };
    const cut = s => { s = s.replace(/\[\d+(?:~\d+)?\]|## |^> ?|\*\*|~~/gm, '').replace(/\s+/g, ' '); const M = [...s.matchAll(all)], f = M.find(m => !han(s[m.index - 1])) || M[0], i = f ? f.index : 0; return mark((i > 40 ? '…' : '') + s.slice(i > 40 ? i - 40 : 0, i + 110) + (s.length > i + 110 ? '…' : '')); };
    const flatten = (x, k) => typeof x === 'string' ? [x] : x && typeof x === 'object' ? Object.entries(x).flatMap(([a, v]) => a === 'see' || a === 'type' || a === 'to' ? [] : flatten(v)) : [];
    /* 이름 점수: 제목과 같음 > 다른 이름과 같음 > 앞부분이 같음 > 낱말 하나와 같음 > 들어 있음 */
    const near = (L, first = 0) => Math.max(0, ...L.map((s, i) => { const f = flat(s), t = i <= first; if (f === fq) return t ? 100 : 90; if (t && flat(s.replace(/\(.*\)$/, '')) === fq) return /대체역사|외전/.test(s) ? 108 : 99; const w = s.split(/[\s·・:()/]+/).map(flat); if (w.includes(fq)) return (t ? 80 : 60) + (f.startsWith(fq) ? 5 : 0); if (f.startsWith(fq)) return t ? 70 : 50; if (w.some(x => x.startsWith(fq))) return t ? 45 : 35; if (f.includes(fq)) return t ? 30 : 20; return words.length > 1 && words.every(x => f.includes(flat(x))) ? 25 : 0; }));
    const doc = (kind, h, o, title, L, body, sm) => ({ kind, h, o, title, L, body, sm, s: (x => x && x - (/\((?:대체역사|외전)\)|^\d부 .+요시카게\(/.test(title) && flat(title) !== fq ? 12 : 0))(near(L)), b: score(body) });
    const docs = [
      ...D.people.map(p => { const a = D.articles['p-' + p.id]; return doc('등장인물', 'p-' + p.id, p, p.name, [...names(p), ...(a?.alias || [])], [p.desc, ...flatten(p.skills), ...flatten(a)].join('\n')); }),
      ...D.abilities.map(a => doc('스탠드·능력', 'a-' + a.id, a, a.name, [...names(a), ...(a.ruby ? [a.ruby] : [])], [a.desc, ...flatten(D.articles['a-' + a.id])].join('\n'), D.byP[a.user]?.name)),
      ...D.world.map(w => doc('세계관', 'w-' + w.id, null, w.title, [w.title], [w.summary, ...w.blocks.flatMap(b => b.text || b.items || [b.head, ...(b.rows || [])].map(r => [].concat(r || []).join(' '))), ...flatten(D.articles['w-' + w.id])].join('\n'))),
      ...D.story.map(a => doc('줄거리', a.id, null, arcName(a), [arcName(a), a.name, a.title || ''], '', `${a.from}~${a.to}어장`)),
    ];
    const pop = d => d.pop ??= d.o ? appears(d.o).length : 0;
    const best = docs.filter(d => d.s).sort((a, b) => b.s - a.s || pop(b) - pop(a) || a.title.length - b.title.length);
    const T = D.threads.filter(t => t.ft).map(t => { const L = t.ft.split('\n').map((s, i) => [s, score(s) * (i < 2 ? 5 : 1)]).filter(x => x[1]); return { t, L, s: L.reduce((a, x) => a + x[1], 0) }; }).filter(x => x.L.length).sort((a, b) => b.s - a.s || a.t.n - b.t.n);
    const R = (h, t, d, sm = '') => `<a class="res" href="#${h}"><b>${mark(t)}${sm ? ` <small>${esc(sm)}</small>` : ''}</b><span>${d}</span></a>`;
    const show = (d, kind) => { const al = d.L.slice(1).find(x => flat(x) === fq) || !flat(d.title).includes(fq) && d.L.slice(1).find(x => flat(x).includes(fq)); return R(d.h, d.title, cut(d.body.split('\n').find(x => x && !/^(>|#)/.test(x) && (kind || score(x))) || d.body), [kind && d.kind, d.sm, kind && al !== d.title && al].filter(Boolean).join(' · ')); };
    const num = q.match(/^(\d+)\s*(?:어장)?$/), nt = num && D.byT[+num[1]];
    const rest = k => docs.filter(d => d.kind === k && !d.s && d.b).sort((a, b) => b.b - a.b || pop(b) - pop(a));
    const thr = T.length && [`어장 (${T.length})`, T.map(({ t, L }) => { const m = L.reduce((a, x) => x[1] > a[1] ? x : a); return R('t-' + t.n, t.n + '어장', cut(m[0]), L.length > 1 ? `외 ${L.length - 1}곳` : ''); }).join('')];
    const body = ['등장인물', '스탠드·능력', '세계관'].map(k => { const L = rest(k); return L.length && [`${k} 본문 (${L.length})`, L.map(d => show(d)).join('')]; });
    const n = best.length + (nt ? 1 : 0) + T.length + docs.filter(d => !d.s && d.b).length;
    return `<h1 class="title">「${esc(q)}」 검색 결과</h1><p class="lead">${n}건${n ? '' : '. 검색 결과가 없다.'}</p><article class="art">${n ? article([
      (best.length || nt) && [`이름이 맞는 문서 (${best.length + (nt ? 1 : 0)})`, (nt ? R('t-' + nt.n, nt.n + '어장', esc(nt.headline || nt.title || '')) : '') + best.map(d => show(d, 1)).join('')],
      ...(words.length > 1 && !best.length ? [thr, ...body] : [...body, thr])]) : ''}</article>`;
  },
  person(id, sub) {
    const p = D.byP[id]; if (!p) return V.none();
    const art = artOf('p-' + id), col = pc(p), st = story(p, art), ab = D.abilities.filter(a => a.user === id || a.also?.includes(id));
    if (sub) return crumb('<a href="#home">대문</a>', `<a href="#p-${id}">${esc(p.name)}</a>`) + `<h1 class="title">${esc(p.name)}/작중 행적</h1>${see([['상위 문서는', 'p-' + id, p.name]])}${abilNav({ user: id, hist: 1 })}<article class="art">${article(art.full ? art.full.map(([t, sub]) => [t, '', sub.map(([u, L]) => [u, L.map(x => para(x, id)).join('')])]) : st.parts.map(([a, L]) => [a.name + (a.title && a.title.length < 14 ? ' ' + a.title : ''), paras(L, id)]))}</article>`;
    const split = !!art.parts;
    const S = [
      ['개요', (art.intro || st.lead).map(x => para(x, id)).join('')],
      (art.traits || st.traits) && ['특징', (art.traits || st.traits).map(x => para(x, id)).join('')],
      art.hist ? ['작중 행적', '', art.hist.map(([t, L]) => [t, L.map(x => para(x, id)).join('')])] : (art.parts || st.parts.length) && ['작중 행적', split ? `<div class="main-link">자세한 내용은 <a href="#p-${id}/history">${esc(p.name)}/작중 행적</a> 문서에 있다.</div>` : '', split ? art.parts.map(([a, t]) => [a, `<p>${rich(t, id)}</p>`]) : st.parts.map(([a, L, n]) => [a.name + (a.title && a.title.length < 14 ? ' ' + a.title : ''), n ? L.map(x => para(x, id)).join('') : paras(L, id)])],
      art.abil ? ['능력', '', art.abil.map(([t, L]) => [t, L.map(x => para(x, id)).join('')])] : (ab.length || p.skills?.length || p.abn?.length) && ['능력', '', [
        ...abilSec(ab, p, id)]],
      art.rels && ['인물 관계', `<div class="rels">${art.rels.map(([q, t]) => { const o = D.byP[q]; return `<div class="relc">${mono(o)}<strong><a href="#p-${q}">${esc(o.name)}</a></strong><p>${rich(t, q)}</p></div>`; }).join('')}</div>`],
      statSec(p),
      art.trivia && ['여담', list(art.trivia, id)],
      apSec(p)];
    /* p.info: 종족·나이·출신은 글(나이가 변한 인물은 [시기, 나이] 목록), 가족은 [인물 id, 관계] 목록(문서가 없는 가족은 id를 비운다) */
    const F = p.info || {}, plainRef = v => v.split(/(\[\d{1,3}\])/).map(x => /^\[\d/.test(x) ? ref(x.slice(1, -1)) : esc(x)).join('');
    const prof = [...['이명', '가명'].map(k => [k, (F[k] || []).map(esc).join('<br>')]), ...['종족', '나이', '출신'].map(k => [k, Array.isArray(F[k]) ? F[k].map(([w, v]) => `<span class="age"><small>${esc(w)}</small>${plainRef(v)}</span>`).join('') : F[k] ? plainRef(F[k]) : '']), ['생일', F['생일'] ? plainRef(F['생일']) : ''], ['가족', (F['가족'] || []).map(([i, r]) => i ? `<a href="#p-${i}">${esc(D.byP[i].name)}</a> (${esc(r)})` : esc(r)).join('<br>')], ...(art.info || []).map(([k, v]) => [k, rich(v, id)])];
    return crumb('<a href="#home">대문</a>', '<a href="#people">등장인물</a>') + `<h1 class="title">${esc(p.name)}</h1>${see([...(art.see || []), ...twins(p)])}${abilNav({ user: id })}${personNav(id)}<article class="art">
    ${box(col, p.name, '', aaPic('p-' + id, p.name) ? '' : p.img ? `<img src="${esc(p.img)}" alt="" style="max-width:100%">` : mono(p), [...prof, ['소속', placeOf(id)], ['상태', `${esc(p.status)}${p.statusAt ? ref(p.statusAt) : ''}`], ['스탠드', [...ab.filter(a => a.kind === '스탠드' && a.user === id).map(a => `<a href="#a-${a.id}">${esc(a.name)}</a>`), ...(p.skills || []).filter(k => k.kind === '스탠드' && !k.of).map(k => esc(k.name))].join('<br>')], ['그 밖의 능력', ab.filter(a => a.kind !== '스탠드' && a.kind !== '물건' && (a.user === id || a.common)).sort((x, y) => !!y.common - !!x.common).slice(0, 6).map(a => `<a href="#a-${a.id}">${esc(a.name)}</a>`).join('<br>')], ['첫 등장', appears(p)[0] ? `<a href="#t-${appears(p)[0]}">${appears(p)[0]}어장</a>` : '']], aaPic('p-' + id, p.name))}${article(S)}</article>`;
  },
  ability(id) {
    const a = D.byA[id]; if (!a) return V.none();
    const art = artOf('a-' + id), u = D.byP[a.user], col = pc(u), st = story(a, art);
    const S = [
      ['개요', (art.intro || (st.traits === undefined ? [st.lead.join(' ')] : st.lead)).map(x => para(x, id)).join('')],
      art.powers && [a.kind === '물건' ? '쓰임' : '능력', '', art.powers.map(([t, L]) => [t, L.map(x => para(x, id)).join('')])],
      art.story && ['작중 행적', '', art.story.map(([t, L]) => [t, L.map(x => para(x, id)).join('')])],
      art.stats && ['능력치 변화', table(['시기', ...STATN], art.stats, id)],
      art.limits && ['제약', list(art.limits, id)],
      art.users && ['사용자', list(art.users, id)],
      ...(a.common || a.sec ? st.parts.map(([x, L]) => [x.name, L.map(y => para(y, id)).join('')]) : []),
      a.common && ['기술', `<div class="scroll"><table class="pab"><thead><tr><th>이름</th><th>사용자</th><th>설명</th></tr></thead><tbody>${techOf(a.kind).map(x => `<tr><td><a href="#${x.h}">${rb({ ...x, name: x.t })}</a></td><td>${x.u.map(i => `<a href="#p-${i}">${esc(D.byP[i].name)}</a>`).join('<br>')}</td><td>${rich(x.d, id)}</td></tr>`).join('')}</tbody></table></div>`],
      !(a.common || a.sec) && !art.intro && st.parts.length && [(st.parts.every(([a]) => /^제\d의 탄환/.test(a.name)) && st.parts.length ? '능력' : '활용'), '', st.parts.map(([x, L, n]) => [x.name, n ? L.map(y => para(y, id)).join('') : paras(L, id)])],
      art.trivia && ['여담', list(art.trivia, id)], apSec(a)];
    return crumb('<a href="#home">대문</a>', '<a href="#abilities">스탠드·능력</a>') + `<h1 class="title">${rb(a)}</h1>${see(art.see)}${abilNav(a)}<article class="art">${box(col, a, a.kind, a.stats ? radar(art.statsNow || a.stats) : '', [['사용자', u ? usersOf(a).map(i => `<a href="#p-${i}">${esc(D.byP[i].name)}</a>`).join(', ') : a.common ? new Set([...techOf(a.kind).flatMap(x => x.u), ...a.also]).size + '명' : esc(a.userText || '')], ['유형', esc(a.type || '')], ['첫 등장', a.first ? `<a href="#t-${a.first}">${a.first}어장</a>` : ''], ...(art.info || []).map(([k, v]) => [k, rich(v, id)])], aaPic('a-' + id, a.name))}${article(S)}</article>`;
  },
  world(id) {
    const w = D.world.find(x => x.id === id); if (!w) return V.none();
    const art = artOf('w-' + id);
    const block = b => b.type === 'p' ? (b.text.startsWith('### ') ? `<h4 class="sub">${esc(b.text.slice(4))}</h4>` : `<p>${rich(b.text)}</p>`) : b.type === 'list' ? list(b.items) : b.type === 'olist' ? `<ol class="items">${b.items.map(x => `<li>${rich(x)}</li>`).join('')}</ol>` : table(b.head, b.rows, null, w.links);
    let S = art.sections?.map(([t, B, sub]) => [t, (B || []).map(block).join(''), (sub || []).map(([u, C]) => [u, C.map(block).join('')])]);
    if (!S) { S = [['개요', `<p>${rich(w.summary)}</p>`]]; w.blocks.forEach(b => b.type === 'h' ? S.push([b.text, '']) : S[S.length - 1][1] += block(b)); }
    return crumb('<a href="#home">대문</a>', '<a href="#world">세계관</a>') + `<h1 class="title">${esc(w.title)}</h1>${navHtml('세계관', 'f0', D.nav.world.map(([g, m]) => [g, m.map(i => ({ id: i, h: 'w-' + i, t: D.world.find(x => x.id === i).title }))]), w.id, D.world.length + '개 문서')}${w.id === 'bosses' ? peopleBox(D.nav.boxes.find(b => b.name === '각 부의 보스들'), null, true) : ''}<article class="art">${article(S)}</article>`;
  },
  none: () => '<h1 class="title">해당 문서가 없다</h1><p><a href="#home">대문으로</a></p>'
};
const curHash = () => { try { return decodeURIComponent(location.hash.slice(1)) || 'home'; } catch (e) { return 'home'; } };
function side() {
  const c = curHash(), tn = c.match(/^t-(\d+)$/), h = tn ? partOf(+tn[1])?.id : c, lk = (k, t, n = '') => `<a href="#${k}"${k === h ? ' aria-current="page"' : ''}><span class="lb">${esc(t)}</span>${n ? `<small>${n}</small>` : ''}</a>`;
  $('side').innerHTML = lk('home', '대문') + lk('people', '등장인물', D.people.length) + lk('abilities', '스탠드·능력', D.abilities.length) + lk('world', '세계관', D.world.length) +
    `<details open><summary>줄거리</summary>${D.story.map(a => lk(a.id, arcName(a), `${a.from}~${a.to}`)).join('')}${lk('sidestories', '외전·IF')}</details>`;
}
function setSide(open) { S.open = open; $('side').classList.toggle('open', open); $('scrim').classList.toggle('on', open); $('menu').setAttribute('aria-expanded', String(open)); }
/* 편집기가 글을 고치는 동안 화면을 그 자리에서 다시 그린다 */
function redraw() {
  const h = curHash(), y = scrollY, m = h.match(/^([paw])-([\w-]+?)(\/history)?$/); if (!m) return;
  const shut = new Set([...document.querySelectorAll('#main details:not([open])>summary')].map(x => x.textContent));
  $('main').innerHTML = m[1] === 'p' ? V.person(m[2], m[3]) : m[1] === 'a' ? V.ability(m[2]) : V.world(m[2]);
  document.querySelectorAll('#main details').forEach(d => { d.open = !shut.has(d.querySelector('summary')?.textContent); });
  scrollTo(0, y); document.dispatchEvent(new Event('wiki:draw'));
}
function route() {
  const h = curHash(); let m;
  const tn = h.match(/^t-(\d+)$/), pt = tn ? partOf(+tn[1])?.id : (m = h.match(/^arc-([\w-]+)$/)) ? partOf(D.arcs.find(a => a.id === m[1])?.from)?.id : /^part\d$/.test(h) ? h : null;
  if (tn && pt && document.querySelector(`[data-part="${pt}"]`)) { $('pop').hidden = true; toThread(+tn[1]); document.dispatchEvent(new Event('wiki:draw')); return; }
  const pages = { home: V.home, people: V.people, abilities: V.abilities, world: V.worlds, story: V.story, sidestories: V.sidestories, search: V.search };
  $('main').innerHTML = Object.hasOwn(pages, h) ? pages[h]() : (m = h.match(/^abilities\/(.+)$/)) ? V.abilities() : pt ? V.part(pt) : (m = h.match(/^p-([\w-]+?)(\/history)?$/)) ? V.person(m[1], m[2]) : (m = h.match(/^a-([\w-]+)$/)) ? V.ability(m[1]) : (m = h.match(/^(?:w|world)-([\w-]+)$/)) ? V.world(m[1]) : V.none();
  document.title = (() => { const c = $('main').querySelector('.title').cloneNode(true); c.querySelectorAll('rt').forEach(x => x.remove()); return c.textContent; })() + ' - 키라용사 위키'; $('pop').hidden = true; side(); setSide(false); scrollTo(0, 0);
  if (tn && pt) toThread(+tn[1]);
  if ((m = h.match(/^abilities\/(.+)$/))) { const t = [...document.querySelectorAll('.sec>summary h2')].find(x => x.textContent.endsWith(' ' + m[1])); t?.closest('.sec').scrollIntoView(); }
  document.dispatchEvent(new Event('wiki:draw'));
}
addEventListener('hashchange', () => D.nav && route());
$('menu').addEventListener('click', () => setSide(!S.open));
$('scrim').addEventListener('click', () => setSide(false));
addEventListener('keydown', e => { if (e.key === 'Escape' && S.open) { setSide(false); $('menu').focus(); } });
const go = v => { S.q = v; if (location.hash === '#search') route(); else location.hash = 'search'; };
let tq; $('q').addEventListener('input', e => { clearTimeout(tq); tq = setTimeout(() => { const v = e.target.value.trim(); if (D.nav && (v || location.hash === '#search')) go(v); }, 250); });
$('sf').addEventListener('submit', e => { e.preventDefault(); clearTimeout(tq); if (!D.nav) return; const v = $('q').value.trim(), n = v.match(/^(\d+)(어장)?$/); if (n && D.byT[+n[1]]) location.hash = 't-' + +n[1]; else go(v); });
document.addEventListener('click', e => { const b = e.target.closest('[data-all]'); if (b) document.querySelectorAll('.story [data-g]').forEach(d => { if (b.dataset.all) fill(d); d.open = !!b.dataset.all; }); });
document.addEventListener('click', e => {
  const j = e.target.closest('[data-j]'); if (!j) return; e.preventDefault();
  const t = $(j.dataset.j); if (!t) return; for (let x = t; x; x = x.parentElement) if (x.tagName === 'DETAILS') x.open = true; t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
});
/* 미리보기: 인물·능력·세계관 이름이나 어장 번호에 커서를 대면 뜬다. 상자로 커서를 옮겨 안의 링크를 누를 수 있다. */
const pvText = s => String(s || '').replace(/\[\d{1,3}(?:~\d{1,3})?\]/g, '').replace(/\*\*|~~/g, '').trim();
const pvLead = t => (Array.isArray(t) ? t : String(t || '').split(/\n\n+/)).map(pvText).find(x => x && !/^(>|#)/.test(x)) || '';
const pvCut = (s, n = 80) => { if (s.length <= n) return s; const i = s.lastIndexOf('. ', n); return i > 20 ? s.slice(0, i + 1) : s.slice(0, n).replace(/\s+\S*$/, '') + '…'; };
const peek = r => {
  if (r.dataset.t) { const [x, y] = r.dataset.t.split('~').map(Number), t = D.byT[x]; return t && `<b>${x}${y ? '~' + y : ''}어장</b><p>${esc(t.headline || '')}</p><p class="go"><a href="#t-${x}">줄거리</a><a href="${esc(t.url)}" target="_blank" rel="noopener">원문</a></p>`; }
  const m = (r.getAttribute('href') || '').match(/^#([paw])-([\w-]+)$/); if (!m) return;
  const o = m[1] === 'p' ? D.byP[m[2]] : m[1] === 'a' ? D.byA[m[2]] : D.world.find(w => w.id === m[2]); if (!o) return;
  const sub = m[1] === 'a' ? o.kind : m[1] === 'w' ? '세계관' : o.status;
  return `<b><a href="#${m[1]}-${m[2]}">${esc(o.name || o.title)}</a>${sub ? `<small>${esc(sub)}</small>` : ''}</b><p>${esc(pvCut(pvLead(artOf(m[1] + '-' + m[2]).intro || o.desc || o.summary)))}</p>`;
};
let popT, popR = null;
const popHide = () => { clearTimeout(popT); popR = null; $('pop').hidden = true; };
const popShow = r => {
  const b = $('pop'), t = r.isConnected && peek(r); if (!t) return popHide();
  b.innerHTML = t; b.hidden = false; b.scrollTop = 0;
  const q = r.getClientRects()[0] || r.getBoundingClientRect(), w = b.offsetWidth, h = b.offsetHeight; b.style.left = Math.max(12, Math.min(innerWidth - w - 12, q.left + q.width / 2 - w / 2)) + 'px'; b.style.top = (q.top - h - 6 > 70 ? q.top - h - 6 : q.bottom + 6) + 'px';
};
const pop = e => {
  if (!D.nav || e.type !== 'focusin' && !matchMedia('(hover:hover)').matches) return;
  if (e.target.closest?.('#pop')) { clearTimeout(popT); popR = $('pop'); return; }
  const r = e.target.closest?.('#main [data-t], #main a[href^="#p-"], #main a[href^="#a-"], #main a[href^="#w-"]') || null;
  if (r === popR || !r && !popR) return;
  clearTimeout(popT); popR = r;
  popT = r ? setTimeout(popShow, 180, r) : setTimeout(popHide, 250);
};
document.addEventListener('mouseover', pop); document.addEventListener('mousemove', pop, { passive: true }); document.addEventListener('focusin', pop); addEventListener('scroll', popHide, { passive: true });
addEventListener('keydown', e => { if (e.key === 'Escape') popHide(); });
document.addEventListener('click', e => { if (e.target.closest('a')) popHide(); });
window.WIKI = { D, artOf, route, redraw, curHash, prep, episode };
}
