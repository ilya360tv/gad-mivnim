/* ==========================================================================
   GAD MIVNIM — data-store.js: שכבת הנתונים האמיתית (Supabase) לאתר ולמערכת הניהול.
   מחליף את js/demo-store.js (שנשאר בתיקייה, לא נטען — לגרסת הדגמה לא מקוונת בעתיד).
   - הדפדפן משתמש רק בכתובת הפרויקט ובמפתח הציבורי (js/supabase-config.js).
     מה שכל משתמש רואה/כותב נקבע במסד הנתונים (RLS) — לא כאן.
   - אישור בקשות, איפוס סיסמה והשעיית מנויים: דרך /api/approve, /api/reset-password ו-/api/suspend (צד שרת, Vercel).
   - סיסמה זמנית נשמרת ב-temp_credentials עד שהקבלן מחליף אותה (הטריגר במסד מוחק את השורה).
     קורא אותה רק מנהל (RLS). ההתחברות עצמה מנוהלת ע"י supabase-js (sessionStorage — עד "יציאה" / סגירת הדפדפן).
   - אין שום נתוני תשלום / כרטיס אשראי.
   ========================================================================== */

(function () {
  var CFG = window.GM_SUPABASE || {};
  var LIB = 'https://esm.sh/@supabase/supabase-js@2.49.4';
  var EMAIL_DOMAIN = 'users.gad-mivnim.app';
  var BUCKET = 'applicant-docs';
  var MAX_FILE = 5 * 1024 * 1024;
  var RATE_KEY = 'gm:lastSubmit';
  var RATE_MS = 30 * 1000;

  /* ---------- רשימת התחומים — מקור יחיד (זהה לגרסת ההדגמה) ---------- */
  var GENERAL = 'קבלן כללי';
  var MAX_FIELDS = 3;
  var FIELDS = [
    { id: 'general',    name: GENERAL,             key: 'tn_fld_general' },
    { id: 'build',      name: 'בנייה',             key: 'tn_fld_build' },
    { id: 'additions',  name: 'תוספות בנייה',      key: 'tn_fld_additions' },
    { id: 'renovation', name: 'שיפוץ מבנים',       key: 'tn_fld_renovation' },
    { id: 'electric',   name: 'חשמל ותקשורת',      key: 'tn_fld_electric' },
    { id: 'plumbing',   name: 'אינסטלציה וביוב',   key: 'tn_fld_plumbing' },
    { id: 'sealing',    name: 'איטום ובידוד',      key: 'tn_fld_sealing' },
    { id: 'envelope',   name: 'עבודות מעטפת',      key: 'tn_fld_envelope' },
    { id: 'tama',       name: 'תמ"א',              key: 'tn_fld_tama' },
    { id: 'drywall',    name: 'גבס ודקורציה',      key: 'tn_fld_drywall' },
    { id: 'paint',      name: 'צבע וציפויים',      key: 'tn_fld_paint' },
    { id: 'heights',    name: 'עבודות גובה',       key: 'tn_fld_heights' },
    { id: 'garden',     name: 'גינון ופיתוח',      key: 'tn_fld_garden' },
    { id: 'glazing',    name: 'אלומיניום וזגגות',  key: 'tn_fld_glazing' },
    { id: 'metal',      name: 'מסגרות ושערים',     key: 'tn_fld_metal' },
    { id: 'tiling',     name: 'ריצוף וחיפויים',    key: 'tn_fld_tiling' },
    { id: 'allworks',   name: 'כל עבודות המבנה',   key: 'tn_fld_allworks' }
  ];
  var TENDER_FIELDS = FIELDS.filter(function (f) { return f.name !== GENERAL; });

  function fieldsOf(a) { return a && a.fields && a.fields.length ? a.fields : [GENERAL]; }
  function isGeneral(a) { return fieldsOf(a).indexOf(GENERAL) !== -1; }
  function normalizeFields(list) {
    var names = (list || []).filter(function (n) { return FIELDS.some(function (f) { return f.name === n; }); });
    if (names.indexOf(GENERAL) !== -1) { return [GENERAL]; }
    return FIELDS.filter(function (f) { return names.indexOf(f.name) !== -1; }).map(function (f) { return f.name; }).slice(0, MAX_FIELDS);
  }

  /* ---------- לקוח Supabase (נטען פעם אחת, לפי אזור: "site" = קבלנים, "staff" = צוות) ---------- */
  // manage.html / admin.html / content.html / inquiries.html חולקים התחברות אחת. עמוד המכרזים נפרד (מנהל שפותח אותו לא "נכנס" בו כקבלן)
  var area = /\/(manage|admin|content|consultant-pricing|inquiries|quotes)(\.html)?$/.test(location.pathname) ? 'staff' : 'site';
  var clientPromise = null;
  function client() {
    if (!clientPromise) {
      if (!CFG.url || !CFG.key) { return Promise.reject(new Error('not_configured')); }
      var store;
      try { store = window.sessionStorage; store.getItem('x'); } catch (e) { store = undefined; }
      clientPromise = import(LIB).then(function (mod) {
        return mod.createClient(CFG.url, CFG.key, {
          auth: { storageKey: 'gm-auth-' + area, storage: store, persistSession: true, autoRefreshToken: true, detectSessionInUrl: area === 'staff' }
        });
      });
      clientPromise.catch(function () { clientPromise = null; });   // כשל רשת — ניסיון חוזר בפעם הבאה
    }
    return clientPromise;
  }
  // תוצאה של supabase-js → נתונים, או זריקת שגיאה
  function unwrap(res) {
    if (res.error) { throw res.error; }
    return res.data;
  }
  var uuid = function () {
    if (window.crypto && crypto.randomUUID) { return crypto.randomUUID(); }
    var b = new Uint8Array(16);
    crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };

  /* ---------- המרות שורה ↔ אובייקט (שמות כמו בגרסת ההדגמה) ---------- */
  function tenderOut(r) {
    return { id: r.id, title: r.title || '', field: r.field || '', location: r.location || '', description: r.description || '',
      openDate: r.open_date || '', deadline: r.deadline || '', status: r.status, createdAt: r.created_at };
  }
  function tenderIn(t) {
    var o = {};
    if ('title' in t) { o.title = t.title; }
    if ('field' in t) { o.field = t.field; }
    if ('location' in t) { o.location = t.location; }
    if ('description' in t) { o.description = t.description; }
    if ('openDate' in t) { o.open_date = t.openDate || null; }
    if ('deadline' in t) { o.deadline = t.deadline || null; }
    if ('status' in t) { o.status = t.status; }
    return o;
  }
  function applicantOut(r) {
    var p = r.profiles || null;
    return {
      id: r.id, type: r.type, roleSlug: r.role_slug || '', fullName: r.full_name || '', phone: r.phone || '', email: r.email || '',
      fields: r.fields || [], years: r.experience_years == null ? '' : r.experience_years, area: r.work_area || '', note: r.note || '',
      status: r.status, createdAt: r.created_at, profileId: r.profile_id || null,
      userCode: p ? p.user_code || '' : '', subscription: p ? p.subscription : 'none', profileStatus: p ? p.status : '',
      docs: (r.applicant_docs || []).map(function (d) {
        return { id: d.id, type: d.doc_type, path: d.storage_path, createdAt: d.created_at, checked: !!d.checked_by_admin,
          adminNote: d.admin_note || '', checkedBy: d.checked_by || '', checkedAt: d.checked_at || '', fileName: d.file_name || '', fileSize: d.file_size || 0, meets: d.meets === true };
      }),
      // הסכם דיגיטלי (קבלן בית) — שדות שלב 1 + בדיקת המנהל
      entityType: r.entity_kind || '', entityOther: r.entity_other || '', idNumber: r.id_number || '', contactName: r.contact_name || '', contactRole: r.contact_role || '',
      address: r.address || '', regions: r.activity_areas || '', license: r.license_info || '', employees: r.employee_count == null ? '' : r.employee_count,
      reviewChecks: r.review_checks || {}, reviewNotes: r.review_notes || '', reviewedBy: r.reviewed_by || '', reviewedAt: r.reviewed_at || '',
      notifyChannels: r.notify_channels || [], docsRequested: r.docs_requested || [],
      statusNote: r.status_note || '', submittedAt: r.submitted_at || '', statusChangedAt: r.status_changed_at || '',
      agreement: agreementOut((r.agreement_acceptances || [])[0] || (r.agreement_acceptances && !Array.isArray(r.agreement_acceptances) ? r.agreement_acceptances : null)),
      billing: subscriptionOut((r.subscriptions || [])[0] || (r.subscriptions && !Array.isArray(r.subscriptions) ? r.subscriptions : null))
    };
  }
  function agreementOut(g) {
    if (!g) { return null; }
    return { version: g.agreement_version, sha256: g.agreement_sha256, acceptedAt: g.accepted_at, signerName: g.signer_name, signerRole: g.signer_role || '',
      city: g.signing_city || '', signaturePath: g.signature_path, pdfPath: g.pdf_path || '', ip: g.ip_address || '', userAgent: g.user_agent || '',
      consents: { read: g.consent_read, fee: g.consent_review_fee, annual: g.consent_annual, confidentiality: g.consent_confidentiality, privacy: g.consent_privacy } };
  }
  function subscriptionOut(s2) {
    if (!s2) { return null; }
    var charges = (s2.charges || []).map(function (c) {
      return { id: c.id, amount: Number(c.amount) || 0, kind: c.kind, installment: c.installment, status: c.status, dueAt: c.due_at || '', providerRef: c.provider_ref || '' };
    }).sort(function (a, b) { return (a.installment || 0) - (b.installment || 0); });
    var next = charges.filter(function (c) { return c.status === 'scheduled' || c.status === 'awaiting_provider'; })[0] || null;
    return { id: s2.id, status: s2.status, monthlyAmount: Number(s2.monthly_amount) || 0, startedAt: s2.started_at || '', endsAt: s2.ends_at || '',
      provider: s2.provider || '', charges: charges, nextCharge: next };
  }

  /* ---------- הגבלת קצב פשוטה (שליחה אחת ל-30 שניות מאותו דפדפן) ---------- */
  function rateLimited() {
    var last = 0;
    try { last = parseInt(localStorage.getItem(RATE_KEY) || '0', 10) || 0; } catch (e) {}
    return Date.now() - last < RATE_MS;
  }
  function markSubmit() { try { localStorage.setItem(RATE_KEY, String(Date.now())); } catch (e) {} }

  /* ---------- קבצים ---------- */
  var MIME = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png',
    doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' };
  function extOf(name) { var m = /\.([a-z0-9]+)$/i.exec(name || ''); return m ? m[1].toLowerCase() : ''; }
  // types: רשימת סיומות מותרות לשדה הזה
  function checkFile(file, types) {
    if (!file) { return null; }
    if (types.indexOf(extOf(file.name)) === -1 || !MIME[extOf(file.name)]) { return 'type'; }
    if (file.size > MAX_FILE) { return 'size'; }
    return null;
  }

  /* ---------- הרשמה ציבורית (קבלן / צוות / משרה) ---------- */
  // a: { type, fullName, phone, email?, fields?, years?, area?, note?, roleSlug?, files?: [{ file, docType }] }
  // מחזיר Promise; שגיאות: 'rate' (מוקדם מדי), 'invalid', או שגיאת רשת/מסד
  function submitApplicant(a) {
    if (rateLimited()) { return Promise.reject(new Error('rate')); }
    var type = a.type === 'team' || a.type === 'job' ? a.type : 'contractor';
    var row = {
      id: uuid(), type: type, full_name: String(a.fullName || '').trim().slice(0, 120), phone: String(a.phone || '').trim().slice(0, 30),
      status: 'pending'
    };
    if (!row.full_name || !row.phone) { return Promise.reject(new Error('invalid')); }
    var mail = String(a.email || '').trim();
    if (type === 'contractor') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) || mail.toLowerCase().endsWith('@users.gad-mivnim.app')) {
        return Promise.reject(new Error('email'));
      }
      row.email = mail.slice(0, 200);
    } else if (mail) { row.email = mail.slice(0, 200); }
    if (type !== 'job') { row.fields = type === 'team' ? (a.fields || []).filter(Boolean).slice(0, 1) : normalizeFields(a.fields); }
    if (type === 'team') {
      var y = parseInt(a.years, 10);
      row.experience_years = isNaN(y) ? null : Math.max(0, Math.min(60, y));
      row.work_area = String(a.area || '').trim().slice(0, 120) || null;
    }
    if (type === 'job') { row.role_slug = String(a.roleSlug || '').slice(0, 60) || null; }
    if (a.note) { row.note = String(a.note).trim().slice(0, 2000); }
    var files = (a.files || []).filter(function (f) { return f && f.file; });

    return client().then(function (sb) {
      // בלי select אחרי insert — לאורח אין הרשאת קריאה (RLS). המזהה נוצר כאן בדפדפן.
      return sb.from('applicants').insert(row).then(unwrap).then(function () {
        markSubmit();
        var ping = function () {
          return fetch('/api/registration-notify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ applicantId: row.id })
          }).catch(function () {});
        };
        return files.reduce(function (p, f, i) {
          return p.then(function () {
            var ext = extOf(f.file.name);
            var path = 'incoming/' + row.id + '/' + f.docType + '-' + Date.now() + '-' + i + '.' + ext;
            return sb.storage.from(BUCKET).upload(path, f.file, { contentType: MIME[ext], upsert: false }).then(unwrap).then(function () {
              return sb.from('applicant_docs').insert({ applicant_id: row.id, doc_type: f.docType, storage_path: path }).then(unwrap);
            });
          });
        }, Promise.resolve()).then(ping, function (err) { return ping().then(function () { throw err; }); });
      });
    });
  }

  /* ---------- התחברות ---------- */
  function normalizeUserCode(code) { return String(code || '').trim().toUpperCase(); }
  function codeToEmail(code) { return normalizeUserCode(code).toLowerCase() + '@' + EMAIL_DOMAIN; }

  function myProfile(sb) {
    return sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      if (!s) { return null; }
      return sb.from('profiles').select('id, role, full_name, fields, user_code, status, subscription, can_publish').eq('id', s.user.id).maybeSingle().then(unwrap)
        .then(function (p) {
          if (!p) { return null; }
          var meta = s.user.user_metadata || {};
          return { id: p.id, role: p.role, fullName: p.full_name || '', fields: p.fields || [], userCode: p.user_code || '',
            status: p.status, subscription: p.subscription, canPublish: !!p.can_publish, email: s.user.email || '', mustChange: !!meta.must_change_password };
        });
    });
  }
  var activeContractor = function (p) { return !!p && p.role === 'contractor' && p.status === 'approved' && p.subscription === 'active'; };
  var activeAdmin = function (p) { return !!p && p.role === 'admin' && p.status === 'approved'; };

  // קבלן: קוד משתמש + סיסמה → הפרופיל (או null אם שגוי / לא מאושר / מנוי לא פעיל)
  function signInContractor(code, password) {
    var userCode = normalizeUserCode(code);
    if (!/^GM-\d{3,}$/.test(userCode) || !password) { return Promise.resolve(null); }
    return client().then(function (sb) {
      return sb.auth.signInWithPassword({ email: codeToEmail(userCode), password: password }).then(function (r) {
        if (r.error) { return null; }
        return myProfile(sb).then(function (p) {
          if (activeContractor(p)) { return p; }
          return sb.auth.signOut().then(function () { return null; });
        });
      });
    });
  }
  // הכניסה השמורה של הקבלן (אם עדיין מאושר עם מנוי פעיל)
  function currentContractor() {
    return client().then(function (sb) {
      return myProfile(sb).then(function (p) {
        if (activeContractor(p)) { return p; }
        if (p) { return sb.auth.signOut().then(function () { return null; }); }
        return null;
      });
    });
  }
  function signInAdmin(email, password) {
    if (!email || !password) { return Promise.resolve(null); }
    return client().then(function (sb) {
      return sb.auth.signInWithPassword({ email: String(email).trim(), password: password }).then(function (r) {
        if (r.error) { return null; }
        return myProfile(sb).then(function (p) {
          if (activeAdmin(p)) { return p; }
          return sb.auth.signOut().then(function () { return null; });
        });
      });
    });
  }
  // צוות: עורך תוכן או מנהל (התחברות משותפת: gm-auth-staff)
  var activeEditor = function (p) { return !!p && p.status === 'approved' && (p.role === 'editor' || p.role === 'admin'); };
  function signInEditor(email, password) {
    if (!email || !password) { return Promise.resolve(null); }
    return client().then(function (sb) {
      return sb.auth.signInWithPassword({ email: String(email).trim(), password: password }).then(function (r) {
        if (r.error) { return null; }
        return myProfile(sb);                 // גם משתמש שאינו עורך מוחזר — הדף מציג "אין הרשאה" ויציאה
      });
    });
  }
  function currentEditor() {
    return client().then(function (sb) { return myProfile(sb); });
  }
  function currentAdmin() {
    return client().then(function (sb) { return myProfile(sb).then(function (p) { return activeAdmin(p) ? p : null; }); });
  }
  function signOut() {
    // צוות: גם אם השרת לא ענה, ההתחברות נמחקת מהדפדפן — "יציאה" מוציאה משלושת הדפים
    var forget = function () { if (area === 'staff') { try { window.sessionStorage.removeItem('gm-auth-staff'); } catch (e) { /* ignore */ } } };
    return client().then(function (sb) { return sb.auth.signOut(); }).catch(function () {}).then(forget);
  }
  /* ---------- איפוס סיסמת מנהל / מנהל תוכן — הקישור נשלח מהשרת שלנו (/api/forgot-password); הסיסמה נקבעת ב-Supabase Auth (PASSWORD_RECOVERY / updateUser) ---------- */
  var RESET_KEY = 'gm-admin-reset-at', RESET_GAP_MS = 60 * 1000;
  var resetHash = area === 'staff' ? String(location.hash || '') : '';          // נקרא לפני ש-supabase-js מנקה את הכתובת
  var adminReset = {
    isRecovery: /[#&]type=(recovery|invite)(&|$)/.test(resetHash) && /access_token=/.test(resetHash),
    linkError: /[#&]error(_code)?=/.test(resetHash),
    // בקשה אחת לדקה לכל דפדפן (ועוד המגבלות של Supabase). לא מגלים אם הכתובת קיימת — המסך מציג תמיד אותה הודעה.
    request: function (email) {
      var last = 0;
      try { last = parseInt(localStorage.getItem(RESET_KEY) || '0', 10) || 0; } catch (e) {}
      if (Date.now() - last < RESET_GAP_MS) { return Promise.resolve(); }
      try { localStorage.setItem(RESET_KEY, String(Date.now())); } catch (e) {}
      return fetch('/api/forgot-password', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: String(email).trim(), area: area })
      }).then(function () {}, function () {});
    },
    // מאזין ל-PASSWORD_RECOVERY; אם האירוע כבר עבר והסשן קיים — קורא ל-cb בכל זאת. onNone: אין סשן (קישור פג/נוצל).
    watch: function (cb, onNone) {
      var fired = false;
      var once = function () { if (!fired) { fired = true; cb(); } };
      return client().then(function (sb) {
        sb.auth.onAuthStateChange(function (ev) { if (ev === 'PASSWORD_RECOVERY') { once(); } });
        return sb.auth.getSession().then(function (r) {
          if (r.data && r.data.session) { once(); } else if (!fired) { onNone(); }
        });
      }, onNone);
    },
    // מחזיר '' בהצלחה, או קוד שגיאה: same | weak | expired | other
    setPassword: function (password) {
      return client().then(function (sb) {
        return sb.auth.updateUser({ password: password }).then(function (r) {
          if (!r.error) { return ''; }
          var m = String(r.error.message || '').toLowerCase();
          if (m.indexOf('different') !== -1 || m.indexOf('same') !== -1) { return 'same'; }
          if (m.indexOf('weak') !== -1 || m.indexOf('least') !== -1 || m.indexOf('pwned') !== -1) { return 'weak'; }
          if (m.indexOf('session') !== -1 || m.indexOf('jwt') !== -1 || r.error.status === 401) { return 'expired'; }
          return 'other';
        });
      }, function () { return 'other'; });
    },
    // אחרי שינוי: מנתק את כל הסשנים (כולל זה) — חוזרים למסך הכניסה
    finish: function () {
      return client().then(function (sb) { return sb.auth.signOut({ scope: 'global' }); }).catch(function () {});
    }
  };

  // סיסמה חדשה (כניסה ראשונה עם סיסמה זמנית).
  // מחיקת השורה מ-temp_credentials נעשית בטריגר כשה-hash באמת משתנה — לא בבקשה נפרדת,
  // כדי שקבלן לא יוכל להסתיר מהמנהל סיסמה זמנית שעדיין עובדת.
  function changePassword(newPassword) {
    return client().then(function (sb) {
      return sb.auth.updateUser({ password: newPassword, data: { must_change_password: false } }).then(unwrap);
    });
  }

  /* ---------- מכרזים ---------- */
  var tenders = {
    // קבלן: רק מה שה-RLS מתיר (פורסם + בתחומים שלו + מנוי פעיל)
    visible: function () {
      return client().then(function (sb) {
        return sb.from('tenders').select('id, title, field, location, description, open_date, deadline, status, created_at')
          .eq('status', 'published').order('deadline', { ascending: true }).then(unwrap).then(function (rows) { return rows.map(tenderOut); });
      });
    },
    // מנהל: הכל
    list: function () {
      return client().then(function (sb) {
        return sb.from('tenders').select('*').order('created_at', { ascending: false }).then(unwrap).then(function (rows) { return rows.map(tenderOut); });
      });
    },
    add: function (t) {
      return client().then(function (sb) {
        return sb.auth.getUser().then(function (u) {
          var row = tenderIn(t);
          row.created_by = u.data && u.data.user ? u.data.user.id : null;
          return sb.from('tenders').insert(row).select('id').then(unwrap).then(function (created) {
            var id = created && created[0] && created[0].id;
            if (!id) { return created; }
            return callApi('/api/tender-notify', { tenderId: id }).catch(function () {}).then(function () { return created; });
          });
        });
      });
    },
    update: function (id, patch) {
      return client().then(function (sb) { return sb.from('tenders').update(tenderIn(patch)).eq('id', id).then(unwrap); });
    },
    remove: function (id) {
      return client().then(function (sb) { return sb.from('tenders').delete().eq('id', id).then(unwrap); });
    }
  };

  /* ---------- מועמדויות ---------- */
  var applications = {
    // קבלן: מזהי המכרזים שכבר הגיש אליהם
    mine: function () {
      return client().then(function (sb) {
        return sb.from('applications').select('tender_id').then(unwrap).then(function (rows) { return rows.map(function (r) { return r.tender_id; }); });
      });
    },
    add: function (tenderId, note) {
      return client().then(function (sb) {
        return sb.auth.getUser().then(function (u) {
          var uid = u.data && u.data.user ? u.data.user.id : null;
          return sb.from('applications').insert({ tender_id: tenderId, profile_id: uid, note: String(note || '').slice(0, 2000) || null })
            .then(function (r) { if (r.error && r.error.code !== '23505') { throw r.error; } });   // 23505 = כבר הוגש
        });
      });
    },
    remove: function (tenderId) {
      return client().then(function (sb) {
        return sb.auth.getUser().then(function (u) {
          var uid = u.data && u.data.user ? u.data.user.id : null;
          return sb.from('applications').delete().eq('tender_id', tenderId).eq('profile_id', uid).then(unwrap);
        });
      });
    },
    notify: function (tenderId) { return callApi('/api/participate-notify', { tenderId: tenderId }); },
    // מנהל: הכל, עם שם המכרז והקבלן
    list: function () {
      return client().then(function (sb) {
        return sb.from('applications').select('id, tender_id, profile_id, note, created_at, profiles(user_code, full_name, phone, email), tenders(title, field, location)')
          .order('created_at', { ascending: false }).then(unwrap).then(function (rows) {
            var mapped = rows.map(function (r) {
              var prof = r.profiles || {};
              return { id: r.id, tenderId: r.tender_id, profileId: r.profile_id, note: r.note || '', createdAt: r.created_at,
                userCode: prof.user_code || '', fullName: prof.full_name || '', phone: prof.phone || '', email: prof.email || '',
                tender: r.tenders ? { title: r.tenders.title, field: r.tenders.field, location: r.tenders.location } : null };
            });
            var missing = mapped.filter(function (a) { return a.profileId && !a.email; }).map(function (a) { return a.profileId; });
            if (!missing.length) { return mapped; }
            return sb.from('applicants').select('profile_id, email').in('profile_id', missing).then(unwrap).then(function (apps) {
              var by = {};
              (apps || []).forEach(function (a) { if (a && a.email && !by[a.profile_id]) { by[a.profile_id] = a.email; } });
              mapped.forEach(function (a) { if (!a.email && by[a.profileId]) { a.email = by[a.profileId]; } });
              return mapped;
            }, function () { return mapped; });
          });
      });
    }
  };

  /* ---------- בקשות הצטרפות (מנהל) ---------- */
  function sessionAccessToken(result) {
    return result.data && result.data.session ? result.data.session.access_token : '';
  }

  var consultantAuthRecovery = null;
  function renewConsultantToken(sb, rejectedToken) {
    if (!consultantAuthRecovery) {
      consultantAuthRecovery = sb.auth.getSession().then(function (current) {
        var token = sessionAccessToken(current);
        if (token && token !== rejectedToken) { return token; }
        return sb.auth.refreshSession().then(sessionAccessToken);
      }).finally(function () { consultantAuthRecovery = null; });
    }
    return consultantAuthRecovery;
  }

  function callApi(path, body, retryConsultantAuth) {
    return client().then(function (sb) {
      function send(token) {
        return fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token }, body: JSON.stringify(body) })
          .then(function (res) {
            return res.json().catch(function () { return {}; }).then(function (data) {
              if (!res.ok) { var e = new Error(data.error || ('http_' + res.status)); e.status = res.status; e.he = data.message || ''; e.retryAfter = Number(res.headers.get('Retry-After')) || 0; throw e; }
              return data;
            });
          });
      }

      return sb.auth.getSession().then(function (result) {
        var token = sessionAccessToken(result);
        return send(token).catch(function (failure) {
          // בשמירת המחירון, 401 מסוג זה מוחזר לפני כתיבה. מנסים שוב פעם אחת עם התחברות שחודשה.
          if (!retryConsultantAuth || failure.status !== 401 || !/^(missing|invalid)_token$/.test(failure.message)) { throw failure; }
          return renewConsultantToken(sb, token).then(function (freshToken) {
            if (!freshToken) { throw failure; }
            return send(freshToken);
          }, function () { throw failure; });
        });
      });
    });
  }
  /* ---------- כשל בהעלאה: תמיד סיבה מדויקת בעברית (e.he), השלב שבו נכשל והקוד הטכני ---------- */
  var UPLOAD_STEP = { sign: 'קבלת אישור העלאה', storage: 'העלאת הקובץ לאחסון', verify: 'בדיקת הקובץ בשרת' };
  function uploadReason(err, step) {
    if (err && err.he) { return err.he; }                       // הודעה שהשרת (או הדפדפן) כבר ניסחו בעברית
    var msg = String((err && (err.message || err.error)) || err || '');
    var status = Number(err && (err.status || err.statusCode)) || 0;
    var offline = typeof navigator !== 'undefined' && navigator.onLine === false;
    var network = offline || (!status && /failed to fetch|networkerror|network request failed|load failed|fetch failed|dynamically imported module|importing a module/i.test(msg));
    var text;
    if (offline) { text = 'המחשב לא מחובר לאינטרנט. התחברו ונסו שוב'; }
    else if (network) { text = 'אין תקשורת עם ' + (step === 'storage' ? 'שירות האחסון' : 'השרת') + ' — החיבור לאינטרנט נותק או שהכתובת לא נמצאה. בדקו את החיבור ונסו שוב'; }
    else if (status === 413 || /exceeded the maximum allowed size|payload too large/i.test(msg)) { text = 'הקובץ גדול ממה שהאחסון מאפשר'; }
    else if (status === 415 || /mime type/i.test(msg)) { text = 'סוג הקובץ לא מותר באחסון'; }
    else if (step === 'storage' && /expired|signature|invalid token|jwt/i.test(msg)) { text = 'אישור ההעלאה פג תוקף. נסו להעלות שוב'; }
    else if (status === 401 || /missing_token|invalid_token|jwt expired/i.test(msg)) { text = 'ההתחברות פגה. לחצו "יציאה", התחברו מחדש ונסו שוב'; }
    else if (status === 403 || /not_editor|not_admin|not_content_manager|row-level security/i.test(msg)) { text = 'לחשבון הזה אין הרשאה להעלות קבצים. פנו למנהל האתר'; }
    else if (status === 429) {
      var wait = err.retryAfter ? Math.ceil(err.retryAfter / 60) : 0;
      text = 'יותר מדי העלאות ברצף. נסו שוב בעוד ' + (wait > 1 ? wait + ' דקות' : wait === 1 ? 'דקה' : 'כמה דקות');
    }
    else if (status === 408 || status === 504 || /timeout|timed out/i.test(msg)) { text = 'השרת לא ענה בזמן. נסו שוב בעוד דקה'; }
    else if (/server_not_configured/.test(msg)) { text = 'השרת לא מוגדר כראוי (חסרים משתני סביבה). פנו למנהל האתר'; }
    else if (/storage_error/.test(msg)) { text = 'שגיאה בשירות האחסון. נסו שוב בעוד דקה'; }
    else if (status >= 500) { text = 'תקלה בשרת. נסו שוב בעוד דקה'; }
    else if (/decode|encodingerror|source image/i.test(msg + ' ' + ((err && err.name) || ''))) { text = 'הדפדפן לא הצליח לקרוא את הקובץ — ייתכן שהוא פגום'; }
    else { text = 'שגיאה לא צפויה: ' + (msg || 'ללא פרטים'); }
    var tech = [status ? 'קוד ' + status : '', msg && msg.length < 80 ? '⁨' + msg + '⁩' : ''].filter(Boolean).join(', ');   // הטקסט הטכני באנגלית מבודד, שלא יתהפך
    return 'ההעלאה נכשלה: ' + text + ' (' + [UPLOAD_STEP[step] ? 'שלב: ' + UPLOAD_STEP[step] : '', tech].filter(Boolean).join(' · ') + ')';
  }
  function uploadStep(step, promise) {
    return promise.catch(function (err) {
      if (window.console) { console.warn('upload failed at step "' + step + '"', err); }
      var e = new Error(String((err && (err.message || err.error)) || 'upload_failed'));
      e.status = Number(err && (err.status || err.statusCode)) || 0;
      e.step = step;
      e.he = uploadReason(err, step);
      throw e;
    });
  }

  var applicants = {
    list: function () {
      return client().then(function (sb) {
        return Promise.all([
          sb.from('applicants')
            .select('*, profiles(user_code, status, subscription), applicant_docs(*), agreement_acceptances(*), subscriptions(*, charges(*))')
            .order('created_at', { ascending: false }),
          sb.from('temp_credentials').select('profile_id, temp_password')
        ]).then(function (res) {
          var rows = unwrap(res[0]);
          var creds = unwrap(res[1]) || [];
          var byId = {};
          creds.forEach(function (c) {
            if (c && c.profile_id && c.temp_password) { byId[c.profile_id] = c.temp_password; }
          });
          return rows.map(function (r) {
            var a = applicantOut(r);
            a.tempPassword = a.profileId && byId[a.profileId] ? byId[a.profileId] : '';
            return a;
          });
        });
      });
    },
    // צוות / משרה — עדכון סטטוס בלבד (בלי משתמש התחברות)
    setStatus: function (id, status) {
      return client().then(function (sb) { return sb.from('applicants').update({ status: status }).eq('id', id).then(unwrap); });
    },
    // קבלן — דרך השרת: קוד GM + סיסמה זמנית (גם נשמרת למנהל עד ההחלפה)
    approve: function (id, fields) { return callApi('/api/approve', { applicantId: id, fields: fields }); },
    // איפוס: סיסמה זמנית חדשה. התשובה לא כוללת את הסיסמה — היא נטענת מחדש לשורה.
    resetPassword: function (profileId) { return callApi('/api/reset-password', { profileId: profileId }); },
    // השעיה / הפעלה של מנוי
    subscription: function (profileId, action) { return callApi('/api/suspend', { profileId: profileId, action: action }); },
    // קישור הורדה זמני (5 דקות) למסמך
    docUrl: function (path, view) {
      return client().then(function (sb) {
        return sb.storage.from(BUCKET).createSignedUrl(path, 300, view ? undefined : { download: true }).then(unwrap).then(function (d) { return d.signedUrl; });
      });
    },
    // בדיקת בקשת קבלן בית: in_review / missing_docs / reject / checks / doc
    review: function (body) { return callApi('/api/review-application', body); },
    // ניקוי קבצים יתומים (incoming/ ישנים מ-48 שעות בלי בקשה) — בטעינת מערכת הניהול
    cleanupIncoming: function () { return callApi('/api/cleanup-incoming', {}); }
  };

  // POST ציבורי (בלי התחברות) — שגיאה עם קוד השרת (err.message) ו-err.fields אם הוחזרו
  function postJson(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (res) {
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) { var e = new Error(data.error || ('http_' + res.status)); e.status = res.status; e.fields = data.fields || null; e.he = data.message || ''; throw e; }
          return data;
        });
      }, function () { throw new Error('network'); });
  }

  /* ---------- הצטרפות קבלן בית (אשף ההסכם) ----------
     הקבצים עולים רק בהגשה הסופית, לנתיב זמני incoming/<מזהה>/ בבאקט הפרטי (לאורח מותר רק להעלות).
     השמירה עצמה — בשרת (/api/submit-application): IP, זמן, SHA-256 של ההסכם, PDF חתום. */
  var contractorJoin = {
    // קישור העלאה חד-פעמי מהשרת (/api/upload-url) — לאורח אין הרשאת כתיבה ישירה לבאקט
    upload: function (applicantId, docType, file, token) {
      var ext = extOf(file.name);
      if (['pdf', 'jpg', 'jpeg', 'png'].indexOf(ext) === -1) { return Promise.reject(new Error('file_type')); }
      if (file.size > MAX_FILE) { return Promise.reject(new Error('file_size')); }
      return postJson('/api/upload-url', { applicantId: applicantId, docType: docType, ext: ext, size: file.size, token: token || undefined }).then(function (r) {
        return client().then(function (sb) {
          return sb.storage.from(BUCKET).uploadToSignedUrl(r.path, r.token, file, { contentType: MIME[ext] }).then(unwrap).then(function () { return r.path; });
        });
      });
    },
    submit: function (payload) { return postJson('/api/submit-application', payload); },
    resubmitInfo: function (id, token) { return postJson('/api/upload-url', { action: 'resubmit-info', applicantId: id, token: token }); },
    resubmit: function (id, token, docNames) { return postJson('/api/upload-url', { action: 'resubmit-finish', applicantId: id, token: token, docNames: docNames }); },
    // קישור הורדה חדש ל-PDF החתום — רק עם טוקן השלמת המסמכים
    agreementUrl: function (id, token) { return postJson('/api/upload-url', { action: 'resubmit-agreement', applicantId: id, token: token }); },
    // שמירת ה-PDF שחזר מהשרת (הקובץ עצמו, לא עותק חדש).
    // אם הדפדפן חוסם קריאה ישירה — עוברים לקישור החתום, עם download= שכבר על הכתובת.
    savePdf: function (url) {
      if (!/^https:\/\/[^\s]+$/.test(String(url || ''))) { return Promise.reject(new Error('download')); }
      function viaLink() {
        var a = document.createElement('a');
        a.href = url;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      return fetch(url).then(function (r) {
        if (!r.ok) { throw new Error('download'); }
        return r.arrayBuffer();
      }).then(function (buf) {
        var bytes = new Uint8Array(buf);
        var head = bytes.length >= 4 ? String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]) : '';
        if (head !== '%PDF') { throw new Error('download'); }
        var obj = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        var a = document.createElement('a');
        a.href = obj;
        a.download = 'טופס-הרשמה-חתום.pdf';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(obj); }, 4000);
      }).catch(function () { viaLink(); });
    },
    uuid: uuid
  };

  /* ---------- קבלנים מאושרים (מנהל) ---------- */
  var contractors = {
    list: function () {
      return client().then(function (sb) {
        return sb.from('profiles').select('id, full_name, phone, email, fields, user_code, created_at')
          .eq('role', 'contractor').eq('status', 'approved').order('full_name', { ascending: true })
          .then(unwrap).then(function (rows) {
            var mapped = (rows || []).map(function (r) {
              return { id: r.id, fullName: r.full_name || '', phone: r.phone || '', email: r.email || '',
                fields: r.fields && r.fields.length ? r.fields : [GENERAL], userCode: r.user_code || '', createdAt: r.created_at };
            });
            var missing = mapped.filter(function (c) { return !c.email; }).map(function (c) { return c.id; });
            if (!missing.length) { return mapped; }
            return sb.from('applicants').select('profile_id, email').in('profile_id', missing).then(unwrap).then(function (apps) {
              var by = {};
              (apps || []).forEach(function (a) { if (a && a.email && !by[a.profile_id]) { by[a.profile_id] = a.email; } });
              mapped.forEach(function (c) { if (!c.email && by[c.id]) { c.email = by[c.id]; } });
              return mapped;
            }, function () { return mapped; });
          });
      });
    }
  };

  /* ---------- פרסומות בדף הבית (מנהל) ----------
     הטבלה public.ads (RLS: מנהל מלא; הציבור רואה רק פעילות בטווח תאריכים). הקבצים בבאקט הציבורי site-ads.
     העלאה: /api/upload-url (ads-sign → העלאה חתומה → ads-verify בודק MAGIC BYTES וגודל בשרת). מחיקה: ads-delete (שורה + קבצים). */
  var ads = {
    list: function () {
      return client().then(function (sb) {
        return sb.from('ads').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }).then(unwrap);
      });
    },
    add: function (row) { return client().then(function (sb) { return sb.from('ads').insert(row).select().single().then(unwrap); }); },
    update: function (id, patch) { return client().then(function (sb) { return sb.from('ads').update(patch).eq('id', id).then(unwrap); }); },
    reorder: function (ids) {
      return client().then(function (sb) {
        return Promise.all(ids.map(function (id, i) { return sb.from('ads').update({ sort_order: i + 1 }).eq('id', id).then(unwrap); }));
      });
    },
    // kind: 'image' | 'video' (תמונת פוסטר = 'image'). מחזיר את הנתיב בבאקט אחרי שהשרת אישר את הקובץ.
    upload: function (file, kind) {
      var ext = extOf(file.name);
      return uploadStep('sign', callApi('/api/upload-url', { action: 'ads-sign', kind: kind, ext: ext, size: file.size })).then(function (r) {
        return uploadStep('storage', client().then(function (sb) {
          return sb.storage.from('site-ads').uploadToSignedUrl(r.path, r.token, file, { contentType: kind === 'video' ? 'video/mp4' : (MIME[ext] || 'image/jpeg'), cacheControl: '31536000' }).then(unwrap);
        })).then(function () { return uploadStep('verify', callApi('/api/upload-url', { action: 'ads-verify', kind: kind, path: r.path })); });
      });
    },
    remove: function (ids) { return callApi('/api/upload-url', { action: 'ads-delete', ids: ids }); },
    removeFiles: function (paths) { return callApi('/api/upload-url', { action: 'ads-remove-files', paths: paths }); },
    // סטטוס: 'draft' | 'pending' | 'published'. ההרשאות נאכפות ב-RLS, לא כאן.
    notifySubmitted: function (id) { return callApi('/api/upload-url', { action: 'ads-notify-submitted', id: id }); },
    notifyReviewed: function (id) { return callApi('/api/upload-url', { action: 'ads-notify-reviewed', id: id }); },
    // ספריית מדיה: כל הקבצים בבאקט (עם גודל), דורש מדיניות SELECT על storage.objects (20261127100000)
    files: function () {
      return client().then(function (sb) {
        return sb.storage.from('site-ads').list('ads', { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } }).then(unwrap);
      });
    },
    cues: {
      list: function (hostId) { return client().then(function (sb) { return sb.from('ad_cues').select('*').eq('host_ad_id', hostId).order('at_second', { ascending: true }).then(unwrap); }); },
      // מחליף את כל הסימונים של הפרסומת המארחת
      replace: function (hostId, rows) {
        return client().then(function (sb) {
          return sb.from('ad_cues').delete().eq('host_ad_id', hostId).then(unwrap).then(function () {
            if (!rows.length) { return []; }
            return sb.from('ad_cues').insert(rows.map(function (r) { return Object.assign({ host_ad_id: hostId }, r); })).then(unwrap);
          });
        });
      }
    },
    publicUrl: function (path) { return path ? String(CFG.url || '').replace(/\/+$/, '') + '/storage/v1/object/public/site-ads/' + path : ''; }
  };

  /* ---------- מוזיקת רקע (מנהל / מנהל תוכן) ----------
     הטבלה public.music_tracks (RLS: הציבור רואה רק פעילים). הקבצים החדשים בבאקט הציבורי site-music עד שה-Action השעתי מעביר אותם ל-Vercel.
     העלאה: /api/upload-url (music-sign → העלאה חתומה → music-verify בודק MAGIC BYTES וגודל). file_path שמתחיל ב-media/ כבר מוגש מ-Vercel. */
  var music = {
    list: function () {
      return client().then(function (sb) {
        return sb.from('music_tracks').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }).then(unwrap);
      });
    },
    add: function (row) { return client().then(function (sb) { return sb.from('music_tracks').insert(row).select().single().then(unwrap); }); },
    update: function (id, patch) { return client().then(function (sb) { return sb.from('music_tracks').update(patch).eq('id', id).select().single().then(unwrap); }); },
    del: function (id) { return client().then(function (sb) { return sb.from('music_tracks').delete().eq('id', id).then(unwrap); }); },
    reorder: function (ids) {
      return client().then(function (sb) {
        return Promise.all(ids.map(function (id, i) { return sb.from('music_tracks').update({ sort_order: i + 1 }).eq('id', id).then(unwrap); }));
      });
    },
    // מחזיר את הנתיב בבאקט אחרי שהשרת אישר שזה באמת MP3 / M4A עד 15MB
    upload: function (file) {
      var ext = extOf(file.name);
      return uploadStep('sign', callApi('/api/upload-url', { action: 'music-sign', ext: ext, size: file.size })).then(function (r) {
        return uploadStep('storage', client().then(function (sb) {
          return sb.storage.from('site-music').uploadToSignedUrl(r.path, r.token, file, { contentType: ext === 'm4a' ? 'audio/mp4' : 'audio/mpeg', cacheControl: '31536000' }).then(unwrap);
        })).then(function () { return uploadStep('verify', callApi('/api/upload-url', { action: 'music-verify', path: r.path })); });
      });
    },
    removeFiles: function (paths) { return callApi('/api/upload-url', { action: 'music-remove', paths: paths }); },
    // כתובת להשמעה: media/... = Vercel; music/... = הבאקט (עד שהקובץ יעבור ל-Vercel)
    url: function (path) {
      if (!path) { return ''; }
      if (/^media\//.test(path)) { return '/' + encodeURI(path); }
      return String(CFG.url || '').replace(/\/+$/, '') + '/storage/v1/object/public/site-music/' + path;
    }
  };

  /* ---------- CMS (סטודיו תוכן): כל הטבלאות דרך RLS — רק מנהל ומנהל תוכן כותבים; מחיקה = סל מחזור (deleted_at); כל שמירה שומרת גרסה (טריגר) ---------- */
  var CMS_TABLES = ['podcast_episodes', 'projects', 'in_progress', 'partners', 'info_articles', 'job_roles', 'gallery_items', 'page_blocks'];
  var cms = {
    TABLES: CMS_TABLES,
    list: function (table) {
      return client().then(function (sb) {
        return sb.from(table).select('*').is('deleted_at', null).order('sort_order', { ascending: true }).order('created_at', { ascending: true }).then(unwrap);
      });
    },
    blocks: function (page) {
      return client().then(function (sb) {
        return sb.from('page_blocks').select('*').eq('page', page).is('deleted_at', null).order('sort_order', { ascending: true }).then(unwrap);
      });
    },
    bin: function (table) {
      return client().then(function (sb) {
        return sb.from(table).select('*').not('deleted_at', 'is', null).order('deleted_at', { ascending: false }).then(unwrap);
      });
    },
    insert: function (table, row) { return client().then(function (sb) { return sb.from(table).insert(row).select().single().then(unwrap); }); },
    update: function (table, id, patch) { return client().then(function (sb) { return sb.from(table).update(patch).eq('id', id).select().single().then(unwrap); }); },
    updateBlock: function (row, patch) {
      return client().then(function (sb) {
        var update = sb.from('page_blocks').update(patch).eq('id', row.id).is('deleted_at', null);
        if (row.updated_at) { update = update.eq('updated_at', row.updated_at); }
        return update.select().maybeSingle().then(unwrap).then(function (saved) {
          if (saved) { return saved; }
          throw Object.assign(new Error('stale_block'), { he: 'התוכן השתנה בינתיים. העתיקו את העריכה לפני רענון העמוד.' });
        });
      });
    },
    trash: function (table, id) { return cms.update(table, id, { deleted_at: new Date().toISOString() }); },
    restore: function (table, id) { return cms.update(table, id, { deleted_at: null }); },
    destroy: function (table, id) { return client().then(function (sb) { return sb.from(table).delete().eq('id', id).then(unwrap); }); },
    reorder: function (table, ids) {
      return client().then(function (sb) {
        return Promise.all(ids.map(function (id, i) { return sb.from(table).update({ sort_order: i + 1 }).eq('id', id).then(unwrap); }));
      });
    },
    versions: function (table, id) {
      return client().then(function (sb) {
        return sb.from('content_versions').select('*').eq('table_name', table).eq('row_id', id).order('saved_at', { ascending: false }).limit(30).then(unwrap);
      });
    },
    purgeBin: function () { return client().then(function (sb) { return sb.rpc('cms_purge_bin').then(unwrap); }); },
    // מוסר מ-sessionStorage של תצוגה מקדימה: האסימון של המנהל עובר ללשונית התצוגה המקדימה (תקף לשעה)
    previewToken: function () {
      return client().then(function (sb) {
        return sb.auth.getSession().then(function (r) { return r.data && r.data.session ? r.data.session.access_token : ''; });
      });
    },
    // העלאת מדיה (באקט site-media): מחזיר { url, path, thumbUrl? }. הוקטנה בדפדפן לפני כן (ראו js/studio.js).
    upload: function (file, kind, base) {
      var ext = extOf(file.name || (kind === 'thumb' ? 'x.jpg' : ''));
      return uploadStep('sign', callApi('/api/upload-url', { action: 'media-sign', kind: kind, ext: ext, size: file.size, base: base })).then(function (r) {
        return uploadStep('storage', client().then(function (sb) {
          return sb.storage.from('site-media').uploadToSignedUrl(r.path, r.token, file, { contentType: file.type || MIME[ext] || 'application/octet-stream', cacheControl: '31536000' }).then(unwrap);
        })).then(function () { return uploadStep('verify', callApi('/api/upload-url', { action: 'media-verify', kind: kind, path: r.path })); });
      });
    },
    removeFiles: function (paths) { return callApi('/api/upload-url', { action: 'media-remove', paths: paths }); },
    files: function () {
      return client().then(function (sb) {
        return sb.storage.from('site-media').list('media', { limit: 1000, sortBy: { column: 'created_at', order: 'desc' } }).then(unwrap);
      });
    },
    publicUrl: function (path) { return path ? String(CFG.url || '').replace(/\/+$/, '') + '/storage/v1/object/public/site-media/' + path : ''; }
  };

  var editors = {
    list: function () { return callApi('/api/upload-url', { action: 'editors-list' }); },
    create: function (email, role, password, inquiriesAccess) { return callApi('/api/upload-url', { action: 'editors-create', email: email, role: role, password: password, inquiriesAccess: inquiriesAccess || 'none' }); },
    setInquiries: function (id, level) { return callApi('/api/upload-url', { action: 'editors-inquiries', id: id, level: level }); },
    setQuotes: function (id, level) { return callApi('/api/upload-url', { action: 'editors-quotes', id: id, level: level }); },
    setPassword: function (id, password) { return callApi('/api/upload-url', { action: 'editors-password', id: id, password: password }); },
    set: function (id, status) { return callApi('/api/upload-url', { action: 'editors-set', id: id, status: status }); },
    remove: function (id) { return callApi('/api/upload-url', { action: 'editors-remove', id: id }); }
  };

  var consultantPrices = {
    list: function () { return callApi('/api/upload-url', { action: 'consultant-prices-list' }); },
    add: function (consultant, label) {
      return callApi('/api/upload-url', { action: 'consultant-add', consultant: consultant, label: label }, true);
    },
    remove: function (consultant) {
      return callApi('/api/upload-url', { action: 'consultant-remove', consultant: consultant }, true);
    },
    order: function (order) {
      return callApi('/api/upload-url', { action: 'consultant-order', order: order }, true);
    },
    save: function (consultant, agorot, label) {
      return callApi('/api/upload-url', { action: 'consultant-price-save', consultant: consultant, agorot: agorot, label: label }, true);
    }
  };

  /* ---------- פניות מטופס "שירות לקוחות" (inquiries.html). ההרשאה profiles.inquiries_access נאכפת במסד (RLS):
     view — צפייה; manage — גם עדכון סטטוס-שיוך-עדיפות והערות; מחיקה — בעל המערכת בלבד. הוספת פנייה — רק מהשרת. ---------- */
  function inquiryOut(r) {
    return { id: r.id, number: r.number, createdAt: r.created_at, updatedAt: r.updated_at, closedAt: r.closed_at || '',
      firstName: r.first_name || '', lastName: r.last_name || '', phone: r.phone || '', email: r.email || '',
      city: r.city || '', street: r.street || '', building: r.building || '', floor: r.floor || '', apartment: r.apartment || '',
      clientType: r.client_type || '', contactPerson: r.contact_person || '', contactRole: r.contact_role || '',
      serviceType: r.service_type || '', paymentMethod: r.payment_method || '', message: r.message || '',
      consentPrivacy: !!r.consent_privacy, sourcePage: r.source_page || '', ip: r.ip || '', userAgent: r.user_agent || '',
      status: r.status, assignedTo: r.assigned_to || '', priority: r.priority,
      notifyEmail: r.notify_email !== false, notifyWhatsapp: !!r.notify_whatsapp, notifySms: !!r.notify_sms,
      preferredTime: r.preferred_time || '' };
  }
  function visitOut(r) {
    return { id: r.id, inquiryId: r.inquiry_id, startsAt: r.starts_at, duration: r.duration_min, consultant: r.consultant, address: r.address,
      status: r.status, response: r.customer_response || 'none', customerNote: r.customer_note || '', respondedAt: r.responded_at || '', updatedAt: r.updated_at, sequence: r.sequence || 0 };
  }
  // עדכון / מחיקה שה-RLS חוסם לא מחזירים שגיאה אלא אפס שורות
  function touched(rows) { if (!rows || !rows.length) { throw new Error('not_allowed'); } }
  var inquiries = {
    list: function () {
      return client().then(function (sb) {
        var all = [];
        var next = function (from) {
          return sb.from('inquiries').select('*').order('number', { ascending: false }).range(from, from + 999).then(unwrap).then(function (rows) {
            all = all.concat(rows || []);
            return rows && rows.length === 1000 ? next(from + 1000) : all.map(inquiryOut);
          });
        };
        return next(0);
      });
    },
    newerThan: function (number) {
      return client().then(function (sb) {
        return sb.from('inquiries').select('number').gt('number', number).order('number', { ascending: true }).then(unwrap)
          .then(function (rows) { return (rows || []).map(function (r) { return r.number; }); });
      });
    },
    staff: function () { return client().then(function (sb) { return sb.rpc('inquiry_staff').then(unwrap).then(function (rows) { return rows || []; }); }); },
    notes: function (id) {
      return client().then(function (sb) {
        return sb.from('inquiry_notes').select('id, created_at, author_id, body, kind').eq('inquiry_id', id).order('created_at', { ascending: true }).then(unwrap)
          .then(function (rows) { return (rows || []).map(function (n) { return { id: n.id, createdAt: n.created_at, authorId: n.author_id || '', body: n.body, kind: n.kind }; }); });
      });
    },
    addNote: function (id, body, kind) {
      return client().then(function (sb) { return sb.from('inquiry_notes').insert({ inquiry_id: id, body: String(body).slice(0, 4000), kind: kind }).then(unwrap); });
    },
    update: function (id, patch) {
      var o = {};
      if ('status' in patch) { o.status = patch.status; }
      if ('assignedTo' in patch) { o.assigned_to = patch.assignedTo || null; }
      if ('priority' in patch) { o.priority = patch.priority; }
      return client().then(function (sb) { return sb.from('inquiries').update(o).eq('id', id).select('id').then(unwrap).then(touched); });
    },
    remove: function (id) { return client().then(function (sb) { return sb.from('inquiries').delete().eq('id', id).select('id').then(unwrap).then(touched); }); },
    // { level: 'none' | 'view' | 'manage', owner } של המשתמש המחובר
    access: function () {
      return client().then(function (sb) { return sb.rpc('my_inquiry_access').then(unwrap).then(function (a) { return { level: a && a.level || 'none', owner: !!(a && a.owner) }; }); });
    },
    newCount: function () {
      return client().then(function (sb) {
        return sb.from('inquiries').select('id', { count: 'exact', head: true }).eq('status', 'new').then(function (r) { if (r.error) { throw r.error; } return r.count || 0; });
      });
    },
    maintenance: function () { return callApi('/api/upload-url', { action: 'inquiries-maintenance' }); },
    // ביקורים: קריאה מהמסד (RLS); קביעה / ביטול — רק דרך השרת, שגם שולח ללקוח
    visits: function () {
      return client().then(function (sb) {
        var all = [];
        var next = function (from) {
          return sb.from('visits').select('id, inquiry_id, starts_at, duration_min, consultant, address, status, customer_response, customer_note, responded_at, updated_at, sequence')
            .order('starts_at', { ascending: true }).range(from, from + 999).then(unwrap).then(function (rows) {
              all = all.concat(rows || []);
              return rows && rows.length === 1000 ? next(from + 1000) : all.map(visitOut);
            });
        };
        return next(0);
      });
    },
    visitNotifications: function (visitIds) {
      return client().then(function (sb) {
        return sb.from('visit_notifications').select('id, visit_id, channel, kind, status, message_text, created_at, error').in('visit_id', visitIds)
          .order('created_at', { ascending: false }).then(unwrap).then(function (rows) {
            return (rows || []).map(function (n) { return { id: n.id, visitId: n.visit_id, channel: n.channel, kind: n.kind, status: n.status, text: n.message_text, createdAt: n.created_at, error: n.error || '' }; });
          });
      });
    },
    visitSave: function (visit) { return callApi('/api/upload-url', Object.assign({ action: 'visit-save' }, visit)); },
    visitCancel: function (id) { return callApi('/api/upload-url', { action: 'visit-cancel', visitId: id }); },
    // שעות העבודה ביומן (0 = ראשון … 5 = שישי; שעות ריקות = יום חופש). שינוי — רק 'manage' (RLS)
    calendarHours: function () {
      return client().then(function (sb) {
        return sb.from('calendar_hours').select('weekday, opens, closes').order('weekday', { ascending: true }).then(unwrap).then(function (rows) {
          return (rows || []).map(function (r) { return { weekday: r.weekday, opens: String(r.opens || '').slice(0, 5), closes: String(r.closes || '').slice(0, 5) }; });
        });
      });
    },
    saveCalendarHours: function (days) {
      var rows = days.map(function (d) { return { weekday: d.weekday, opens: d.opens || null, closes: d.closes || null }; });
      return client().then(function (sb) {
        return sb.from('calendar_hours').upsert(rows, { onConflict: 'weekday' }).select('weekday').then(function (r) {
          if (r.error && r.error.code === '42501') { throw new Error('not_allowed'); }
          return touched(unwrap(r));
        });
      });
    },
    // רשימת היועצים מהמחירון (אותה רשימה ציבורית של עמוד "שירות לקוחות"), לפי הסדר שנקבע שם
    consultants: function () {
      return fetch('/api/upload-url?view=consultant-prices', { credentials: 'omit' }).then(function (res) {
        if (!res.ok) { throw new Error('catalog_unavailable'); }
        return res.json();
      }).then(function (data) { return (data && data.consultants || []).map(function (c) { return { id: c.id, label: c.label }; }); });
    }
  };


  /* ---------- מערכת הצעות מחיר (quotes.html). ההרשאה profiles.quotes_access נאכפת במסד (RLS):
     view — צפייה והדפסה; manage — יצירה, עריכה, שכפול, העברה לסל ושחזור; מחיקה לצמיתות — בעל המערכת בלבד.
     doc = שדות המסמך ({ quote, company }), items = הפרקים והסעיפים. עמודות הרשימה והסכומים — המסד ממלא לבד. ---------- */
  var QUOTE_LIST = 'id, number, created_at, updated_at, created_by, inquiry_id, legacy_id, status, deleted_at, doc_number, quote_date, client_name, client_address, site_address, phone, mobile, email, subtotal, vat, total';
  var quotes = {
    access: function () {
      return client().then(function (sb) { return sb.rpc('my_quote_access').then(unwrap).then(function (a) { return { level: a && a.level || 'none', owner: !!(a && a.owner) }; }); });
    },
    list: function () {
      return client().then(function (sb) {
        var all = [];
        var next = function (from) {
          return sb.from('quotes').select(QUOTE_LIST).order('number', { ascending: false }).range(from, from + 999).then(unwrap).then(function (rows) {
            all = all.concat(rows || []);
            return rows && rows.length === 1000 ? next(from + 1000) : all;
          });
        };
        return next(0);
      });
    },
    get: function (id) { return client().then(function (sb) { return sb.from('quotes').select('*').eq('id', id).single().then(unwrap); }); },
    create: function (row) { return client().then(function (sb) { return sb.from('quotes').insert(row).select(QUOTE_LIST + ', doc, items').single().then(unwrap); }); },
    // שורות מהמערכת הישנה: legacy_id ייחודי — מה שכבר יובא מדולג
    importMany: function (rows) {
      return client().then(function (sb) { return sb.from('quotes').upsert(rows, { onConflict: 'legacy_id', ignoreDuplicates: true }).select('id').then(unwrap).then(function (r) { return (r || []).length; }); });
    },
    update: function (id, patch) {
      return client().then(function (sb) { return sb.from('quotes').update(patch).eq('id', id).select(QUOTE_LIST).then(unwrap).then(function (rows) { touched(rows); return rows[0]; }); });
    },
    remove: function (id) { return client().then(function (sb) { return sb.from('quotes').delete().eq('id', id).select('id').then(unwrap).then(touched); }); },
    settings: function () { return client().then(function (sb) { return sb.from('quote_settings').select('logo').eq('id', 1).maybeSingle().then(unwrap).then(function (r) { return { logo: r && r.logo || '' }; }); }); },
    saveLogo: function (logo) {
      return client().then(function (sb) { return sb.from('quote_settings').update({ logo: logo || '' }).eq('id', 1).select('id').then(unwrap).then(touched); });
    },
    inquiry: function (id) { return client().then(function (sb) { return sb.from('inquiries').select('id, number, first_name, last_name, phone, email, city, street, building, floor, apartment, contact_person, contact_role, message').eq('id', id).maybeSingle().then(unwrap); }); }
  };

  window.dataStore = {
    inquiries: inquiries, quotes: quotes,
    FIELDS: FIELDS, TENDER_FIELDS: TENDER_FIELDS, GENERAL: GENERAL, MAX_FIELDS: MAX_FIELDS, MAX_FILE: MAX_FILE,
    fieldByName: function (name) { return FIELDS.filter(function (f) { return f.name === name; })[0] || null; },
    fieldsOf: fieldsOf, isGeneral: isGeneral, normalizeFields: normalizeFields,
    checkFile: checkFile, rateLimited: rateLimited, submitApplicant: submitApplicant,
    signInContractor: signInContractor, currentContractor: currentContractor, signInAdmin: signInAdmin, currentAdmin: currentAdmin, signInEditor: signInEditor, currentEditor: currentEditor, activeEditor: activeEditor,
    signOut: signOut, changePassword: changePassword, adminReset: adminReset,
    uploadReason: uploadReason, tenders: tenders, applications: applications, applicants: applicants, contractors: contractors, contractorJoin: contractorJoin, ads: ads, music: music, editors: editors, cms: cms, consultantPrices: consultantPrices
  };
})();
