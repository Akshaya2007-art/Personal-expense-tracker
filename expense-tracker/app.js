const CATS = { Food: ['🍛', '#ff7a45'], Travel: ['🛺', '#2f8cff'], Shopping: ['🛍️', '#e0489e'],
  Bills: ['💡', '#ffb400'], Health: ['💊', '#0f9f7f'], Other: ['✨', '#7c5cdb'] };
// Missing elements (they live on other pages) get a harmless placeholder
const $ = id => document.getElementById(id) || document.createElement('div');
const page = document.body.dataset.page;
const user = localStorage.getItem('user');
if (!user && page !== 'login') location.replace('login.html');
const money = n => '₹' + n.toLocaleString('en-IN');
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
let items = JSON.parse(localStorage.getItem('expenses') || '[]');
let budget = Number(localStorage.getItem('budget') ?? 10000);
let category = 'Food';

const store = () => localStorage.setItem('expenses', JSON.stringify(items));
function el(tag, text = '', cls = '') {
  const e = document.createElement(tag);
  e.textContent = text;
  e.className = cls;
  return e;
}
function render() {
  const month = items.filter(i => i.date.startsWith(today().slice(0, 7)));
  const spent = month.reduce((s, i) => s + i.amount, 0);
  const left = budget - spent;
  $('left').textContent = money(left);
  $('spent').textContent = `Spent ${money(spent)} of ${money(budget)}`;
  $('liquid').style.height = (budget > 0 ? Math.max(0, Math.min(100, left / budget * 100)) : 0) + '%';
  $('jar').style.background = left < 0 ? '#b4233c' : '#3b1d8f';

  const rows = Object.keys(CATS).map(c => [c, month.filter(i => i.category === c).reduce((s, i) => s + i.amount, 0)])
    .filter(r => r[1] > 0).sort((a, b) => b[1] - a[1]);
  $('cats').replaceChildren(...rows.map(([c, sum]) => {
    const row = el('div', '', 'row'), line = el('div', '', 'line'), bar = el('div', '', 'bar');
    line.append(el('span', `${CATS[c][0]} ${c}`), el('b', money(sum)));
    bar.style.cssText = `width:${sum / spent * 100}%;background:${CATS[c][1]}`;
    row.append(line, bar);
    return row;
  }));
  if (!rows.length) $('cats').textContent = 'No expenses this month. Tap Add to record one.';

  $('list').replaceChildren(...[...items].sort((a, b) => b.date.localeCompare(a.date)).map(i => {
    const li = el('li'), del = el('button', '🗑️');
    del.setAttribute('aria-label', 'Delete expense');
    del.onclick = () => {
      if (!confirm('Delete this expense?')) return;
      items = items.filter(x => x.id !== i.id);
      store();
      render();
    };
    li.append(el('b', CATS[i.category][0]), el('span', `${i.note || i.category} (${i.date})`), el('b', money(i.amount)), del);
    return li;
  }));
  if (!items.length) $('list').textContent = 'Your expenses will appear here.';
}

Object.entries(CATS).forEach(([name, [icon]]) => {
  const b = el('button', `${icon} ${name}`, name === category ? 'on' : '');
  b.onclick = () => {
    category = name;
    document.querySelectorAll('#chips button').forEach(x => x.classList.toggle('on', x === b));
  };
  $('chips').append(b);
});
document.querySelectorAll('nav button').forEach(b => {
  b.classList.toggle('on', b.dataset.tab === page);
  b.onclick = () => location.href = b.dataset.tab + '.html';
});
$('date').value = today();
$('budget').value = budget;
$('budget').onchange = e => {
  budget = Math.max(0, Number(e.target.value) || 0);
  localStorage.setItem('budget', budget);
};
$('save').onclick = () => {
  const amount = Number($('amount').value);
  if (!(amount > 0) || !$('date').value) return alert('Enter an amount and a date.');
  items.push({ id: Date.now(), amount, category, note: $('note').value.trim(), date: $('date').value });
  store();
  $('amount').value = $('note').value = '';
  location.href = 'index.html';
};
$('export').onclick = () => {
  const clean = t => `"${t.replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
  const csv = ['Date,Category,Note,Amount', ...items.map(i => [i.date, i.category, clean(i.note), i.amount].join(','))].join('\n');
  const a = el('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = 'expenses.csv';
  a.click();
};
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  $('install').hidden = false;
  $('install').onclick = () => e.prompt();
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
$('hello').textContent = `Hi, ${user}`;
$('login').onclick = () => {
  const name = $('name').value.trim();
  if (!name || !/^\d{4}$/.test($('pin').value)) return alert('Enter your name and a 4-digit PIN.');
  localStorage.setItem('user', name);   // PIN is not stored
  location.replace('index.html');
};
$('logout').onclick = () => {
  localStorage.removeItem('user');
  location.replace('login.html');
};
render();
