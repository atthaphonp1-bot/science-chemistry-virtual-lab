/* โหมดครู: ซ่อนเฉลยจากนักเรียน ปลดล็อกด้วยรหัสของครู
 * ฝังในทุกหน้าโดย tools/inject_site_meta.py (อย่าแก้ในหน้าโดยตรง ให้แก้ที่ไฟล์นี้แล้วรันตัวฝังใหม่)
 *
 * ข้อจำกัดที่ต้องรู้: เว็บนี้เป็นไฟล์สถิตบน GitHub Pages รหัสผ่านจึงตรวจในเบราว์เซอร์เท่านั้น
 * ช่วยกันนักเรียนกดตรวจแล้วเห็นเฉลยโดยไม่ตั้งใจ แต่ไม่ใช่ความลับจริง เพราะเฉลยยังอยู่ในโค้ดของหน้า
 * (ดู "ดูต้นฉบับหน้าเว็บ" ได้) การซ่อนเฉลยจริงต้องย้ายการตรวจไปไว้ฝั่งเซิร์ฟเวอร์ (เช่น Apps Script)
 *
 * วิธีใช้ในโค้ดของหน้า:
 *   TeacherMode.on()                       -> true เมื่อปลดล็อกแล้ว
 *   window.addEventListener('teachermode', e => { e.detail.on })   เมื่อสถานะเปลี่ยน
 *   CSS: .tm-only แสดงเฉพาะครู,  .tm-hide ซ่อนเมื่อเป็นครู
 */
(function () {
  'use strict';
  var H = '__TM_HASH__';                 /* SHA-256 ของ "tm1|" + รหัสผ่าน */
  var K = 'tm_unlock_v1';
  var state = { on: false };
  try { state.on = sessionStorage.getItem(K) === H; } catch (_) {}

  /* SHA-256 สำรอง สำหรับบริบทที่ไม่มี crypto.subtle (เช่นเปิดไฟล์ตรง ๆ) */
  function sha256js(msg) {
    var utf = unescape(encodeURIComponent(msg)), l = utf.length, w = [], i, j;
    var k = [], p = [], isP = function (n) { for (var d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
    for (i = 2; k.length < 64; i++) if (isP(i)) { k.push((Math.pow(i, 1 / 3) * 4294967296) | 0); p.push((Math.pow(i, 1 / 2) * 4294967296) | 0); }
    var h = p.slice(0, 8);
    utf += '\x80'; while (utf.length % 64 - 56) utf += '\x00';
    for (i = 0; i < utf.length; i++) { j = utf.charCodeAt(i); w[i >> 2] |= j << ((3 - i) % 4) * 8; }
    w[w.length] = (l * 8 / 4294967296) | 0; w[w.length] = (l * 8) | 0;
    var rr = function (v, a) { return (v >>> a) | (v << (32 - a)); };
    for (j = 0; j < w.length;) {
      var x = w.slice(j, j += 16), o = h.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var x15 = x[i - 15], x2 = x[i - 2];
        if (i >= 16) x[i] = (x[i - 16] + (rr(x15, 7) ^ rr(x15, 18) ^ (x15 >>> 3)) + x[i - 7] + (rr(x2, 17) ^ rr(x2, 19) ^ (x2 >>> 10))) | 0;
        var a = o[0], e = o[4];
        var t1 = (o[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & o[5]) ^ (~e & o[6])) + k[i] + x[i]) | 0;
        var t2 = ((rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & o[1]) ^ (a & o[2]) ^ (o[1] & o[2]))) | 0;
        o = [(t1 + t2) | 0, a, o[1], o[2], (o[3] + t1) | 0, e, o[5], o[6]];
      }
      for (i = 0; i < 8; i++) h[i] = (h[i] + o[i]) | 0;
    }
    var out = ''; for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (h[i] >> (j * 8)) & 255; out += (b < 16 ? '0' : '') + b.toString(16); }
    return out;
  }
  function sha256(s) {
    try {
      if (window.crypto && crypto.subtle && window.TextEncoder) {
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (buf) {
          return Array.prototype.map.call(new Uint8Array(buf), function (b) { return (b < 16 ? '0' : '') + b.toString(16); }).join('');
        });
      }
    } catch (_) {}
    return Promise.resolve(sha256js(s));
  }

  function apply() {
    document.documentElement.classList.toggle('tm-on', state.on);
    try { window.dispatchEvent(new CustomEvent('teachermode', { detail: { on: state.on } })); } catch (_) {}
    paintBtn();
  }

  window.TeacherMode = {
    on: function () { return state.on; },
    unlock: function (pw) {
      return sha256('tm1|' + String(pw || '')).then(function (hx) {
        if (hx !== H) return false;
        state.on = true; try { sessionStorage.setItem(K, H); } catch (_) {}
        apply(); return true;
      });
    },
    /* ล็อกแล้วโหลดหน้าใหม่ เพื่อล้างเฉลยที่ยังค้างบนจอ (ครูฉายจอแล้วล็อกกลับ นักเรียนต้องไม่เห็น) */
    lock: function () { state.on = false; try { sessionStorage.removeItem(K); } catch (_) {} apply(); try { location.reload(); } catch (_) {} }
  };

  /* ---------- ปุ่มและกล่องใส่รหัส ---------- */
  var btn, dlg;
  function css() {
    var st = document.createElement('style');
    st.textContent =
      'html:not(.tm-on) .tm-only{display:none!important}html.tm-on .tm-hide{display:none!important}' +
      '.tm-btn{position:fixed;left:12px;bottom:12px;z-index:2147482000;min-height:44px;padding:0 14px;border:1px solid rgba(120,130,160,.5);border-radius:999px;background:#fff;color:#334;font:600 14px/1 -apple-system,BlinkMacSystemFont,Thonburi,Sarabun,system-ui,sans-serif;box-shadow:0 4px 14px rgba(20,30,60,.18);cursor:pointer;opacity:.82}' +
      'html.tm-on .tm-btn{background:#176553;color:#fff;border-color:#176553;opacity:1}' +
      '.tm-dlg{position:fixed;inset:0;z-index:2147482500;display:none;align-items:center;justify-content:center;background:rgba(15,25,45,.45);padding:16px}' +
      '.tm-dlg.open{display:flex}.tm-card{width:min(92vw,340px);background:#fff;color:#1d2433;border-radius:18px;padding:20px;box-shadow:0 20px 50px rgba(0,0,0,.3);font:16px/1.5 -apple-system,BlinkMacSystemFont,Thonburi,Sarabun,system-ui,sans-serif}' +
      '.tm-card h2{margin:0 0 6px;font-size:1.1rem}.tm-card p{margin:0 0 12px;color:#4a5570;font-size:.9rem}' +
      '.tm-card input{width:100%;box-sizing:border-box;min-height:44px;padding:8px 12px;border:1px solid #b7c0d6;border-radius:12px;font:inherit}' +
      '.tm-row{display:flex;gap:8px;margin-top:12px}.tm-row button{flex:1;min-height:44px;border-radius:999px;border:1px solid #b7c0d6;background:#fff;font:600 15px inherit;cursor:pointer;color:#1d2433}' +
      '.tm-row button.go{background:#1769e0;border-color:#1769e0;color:#fff}.tm-msg{min-height:1.4em;margin-top:8px;color:#b63f43;font-size:.9rem}';
    document.head.appendChild(st);
  }
  function paintBtn() {
    if (!btn) return;
    btn.textContent = state.on ? '🔓 โหมดครู (กดเพื่อออก)' : '🔒 ครู';
    btn.setAttribute('aria-label', state.on ? 'ออกจากโหมดครู' : 'เข้าโหมดครู ใส่รหัสผ่าน');
  }
  function openDlg() {
    if (state.on) { window.TeacherMode.lock(); return; }
    dlg.classList.add('open'); var i = dlg.querySelector('input'); i.value = ''; dlg.querySelector('.tm-msg').textContent = ''; setTimeout(function () { i.focus(); }, 30);
  }
  function closeDlg() { dlg.classList.remove('open'); btn.focus(); }
  function build() {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'tm-btn'; btn.addEventListener('click', openDlg);
    dlg = document.createElement('div'); dlg.className = 'tm-dlg'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-label', 'โหมดครู');
    dlg.innerHTML = '<div class="tm-card"><h2>โหมดครู</h2><p>ใส่รหัสผ่านเพื่อดูเฉลยและแนวคำตอบ (สำหรับครูเท่านั้น)</p>' +
      '<input type="password" autocomplete="off" aria-label="รหัสผ่านครู"><div class="tm-msg" aria-live="polite"></div>' +
      '<div class="tm-row"><button type="button" class="cancel">ยกเลิก</button><button type="button" class="go">ตกลง</button></div></div>';
    document.body.appendChild(btn); document.body.appendChild(dlg);
    var inp = dlg.querySelector('input'), msg = dlg.querySelector('.tm-msg');
    function submit() {
      window.TeacherMode.unlock(inp.value).then(function (ok) {
        if (ok) closeDlg(); else { msg.textContent = 'รหัสผ่านไม่ถูกต้อง'; inp.select(); }
      });
    }
    dlg.querySelector('.go').addEventListener('click', submit);
    dlg.querySelector('.cancel').addEventListener('click', closeDlg);
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeDlg(); });
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(); });
    apply();
  }
  css(); /* ใส่สไตล์ทันที (สคริปต์อยู่ใน head) เพื่อไม่ให้ .tm-only โผล่แวบก่อน DOMContentLoaded */
  if (state.on) document.documentElement.classList.add('tm-on');
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build); else build();
})();
