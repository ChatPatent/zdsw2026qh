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
