// The few words on screen.
const $ = id => document.getElementById(id);
export function makeUI() {
  let capT = 0, tok = 0, hintNow = '', open = false; const cap = $('cap'), hint = $('hint'), tray = $('tray');
  const ui = {
    say(text, ms = 4200) { const k = ++tok; clearTimeout(capT); cap.classList.remove('on'); setTimeout(() => { if (k !== tok) return; cap.textContent = text; cap.classList.add('on'); }, cap.textContent && capT ? 350 : 30); capT = setTimeout(() => { cap.classList.remove('on'); capT = 0; }, ms); },
    hush() { tok++; clearTimeout(capT); capT = 0; cap.classList.remove('on'); },
    hint(html) { if (html === hintNow) return; hintNow = html; hint.classList.remove('on'); if (html) setTimeout(() => { if (hintNow === html) { hint.innerHTML = html; hint.classList.add('on'); } }, 260); },
    title(on, saved) { $('title').classList.toggle('on', on); $('go').textContent = saved ? 'Carry on mending' : 'Begin'; $('fresh').hidden = !saved; },
    basket(list, pics, cb, back) { tray.innerHTML = ''; const row = document.createElement('div'); row.className = 'row'; list.forEach((f, i) => { const b = document.createElement('button'); b.className = 'scrap'; b.style.setProperty('--r', `${[-3, 1.6, -1.2, 2.8][i % 4]}deg`); b.style.setProperty('--d', `${i * 70}ms`); b.innerHTML = `<img alt="" src="${pics[f.id]}"><b>${f.name}</b><i>${f.from}</i>`; b.onclick = e => { e.stopPropagation(); cb(f.id); }; row.append(b); }); const x = document.createElement('button'); x.className = 'quiet'; x.textContent = 'Not this patch'; x.onclick = e => { e.stopPropagation(); back(); }; tray.append(row, x); open = true; requestAnimationFrame(() => open && tray.classList.add('on')); },
    closeBasket() { open = false; tray.classList.remove('on'); }, end(on) { $('end').classList.toggle('on', on); }, bars(on) { document.body.classList.toggle('corner', on); }, $,
  };
  return ui;
}
