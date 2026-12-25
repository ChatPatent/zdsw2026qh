/* 公共工具
   - 同源部署（WorkBuddy 应用）：自动携带发布网关 sharecode，接口走相对路径；
   - 独立静态托管（GitHub Pages 等）：由页面头部的 window.WB_CONFIG.apiBase 指向后端，
     sharecode 也写入 WB_CONFIG，学生端地址栏保持干净。*/
var WB_CFG = window.WB_CONFIG || {};
var WB_BASE = String(WB_CFG.apiBase || '').replace(/\/+$/, '');
(function () {
  var sc = WB_CFG.sharecode || '';
  if (!sc) { try { sc = new URLSearchParams(location.search).get('sharecode') || ''; } catch (e) {} }
  if (sc && !WB_CFG.sharecode) { try { localStorage.setItem('wb_sharecode', sc); } catch (e) {} }
  if (!sc) { try { sc = localStorage.getItem('wb_sharecode') || ''; } catch (e) {} }
  window.WB_SC = sc;
})();
function apiAbs(p) {
  return /^https?:/i.test(p) ? p : WB_BASE + p;
}
function wbUrl(path) {
  var sc = window.WB_SC || '';
  var u = apiAbs(path);
  if (!sc) return u;
  return u + (u.indexOf('?') >= 0 ? '&' : '?') + 'sharecode=' + encodeURIComponent(sc);
}
async function api(path, opts) {
  var res;
  try { res = await fetch(wbUrl(path), opts); }
  catch (e) { throw new Error('网络请求失败，请检查网络或刷新页面重试（' + e.message + '）'); }
  var data;
  try { data = await res.json(); } catch (e) { data = {}; }
  if (!res.ok) {
    if (data.error) throw new Error(data.error);
    if (res.status === 403) throw new Error('访问被拒绝（403）：请用带分享码的完整链接重新打开本页面');
    throw new Error('请求失败 ' + res.status + '，请刷新页面重试');
  }
  return data;
}
function post(path, body) {
  return api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body) });
}
function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
let _toastTimer;
function toast(msg, ms) {
  const t = document.getElementById('toast');
  if (!t) { alert(msg); return; }
  t.textContent = msg; t.classList.add('on');
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove('on'), ms || 2600);
}
function qurl(params) {
  var s = Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');
  var sc = window.WB_SC || '';
  if (sc) s += (s ? '&' : '') + 'sharecode=' + encodeURIComponent(sc);
  return '?' + s;
}
function decorateLinks() {
  // 仅同源部署（WorkBuddy 网关）需要给站内链接补 sharecode；静态托管不需要
  var sc = window.WB_SC || '';
  if (!sc || WB_BASE) return;
  document.querySelectorAll('a[href]').forEach(function (a) {
    var h = a.getAttribute('href');
    if (!h || /^(https?:|#|mailto:|javascript:)/i.test(h)) return;
    if (h.indexOf('sharecode=') >= 0) return;
    a.setAttribute('href', wbUrl(h));
  });
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decorateLinks);
else decorateLinks();
function openModal(html) {
  const m = document.createElement('div');
  m.className = 'mask'; m.id = 'mask';
  m.innerHTML = '<div class="modal">' + html + '</div>';
  m.addEventListener('click', e => { if (e.target === m) closeModal(); });
  document.body.appendChild(m);
  document.body.style.overflow = 'hidden';
  return m;
}
function closeModal() {
  const m = document.getElementById('mask');
  if (m) m.remove();
  document.body.style.overflow = '';
}

/* ---------- 专利附图：题内展示与点击放大 ---------- */
function figSrc(p) {
  // 静态附图：同源部署（WorkBuddy 网关）需带 sharecode；Pages 静态托管用本地相对路径
  return WB_BASE ? p : wbUrl(p);
}
function figHtml(q, lazy) {
  if (!q || !q.figures || !q.figures.length) return '';
  var s = '<div class="figbox"><div class="fig-note"><b>【附图】</b> ' + esc(q.figure_note || '')
    + '</div><div class="fig-grid">';
  q.figures.forEach(function (fg) {
    s += '<figure class="fig"><img src="' + esc(figSrc(fg.src)) + '" alt="'
      + esc(fg.no + '　' + fg.caption) + '"' + (lazy ? ' loading="lazy"' : '')
      + ' onclick="showFig(this)"><figcaption><b>' + esc(fg.no) + '</b>　'
      + esc(fg.caption) + '</figcaption></figure>';
  });
  s += '</div><div class="refnums">附图标记说明：' + esc((q.refnums || []).join('；'))
    + '</div><div class="tiny" style="margin-top:6px">点击附图可放大查看</div></div>';
  return s;
}
function showFig(img) {
  var old = document.getElementById('figmask');
  if (old) old.remove();
  var m = document.createElement('div');
  m.className = 'figmask'; m.id = 'figmask';
  m.innerHTML = '<div class="figlight"><button class="figclose" onclick="closeFig()">×</button>'
    + '<img src="' + esc(img.src) + '" alt="' + esc(img.alt) + '">'
    + '<div class="cap">' + esc(img.alt) + '</div></div>';
  m.addEventListener('click', function (e) { if (e.target === m) closeFig(); });
  document.body.appendChild(m);
}
function closeFig() {
  var m = document.getElementById('figmask');
  if (m) m.remove();
}
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeFig(); });
