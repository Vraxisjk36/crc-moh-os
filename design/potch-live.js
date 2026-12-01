(function () {
  'use strict';
  const intro = document.querySelector('#welcome .moh-photo-lockup');
  const words = [...document.querySelectorAll('#welcome .word-mask>span')];
  document.getElementById('moh-replay')?.addEventListener('click', () => {
    intro.classList.remove('moh-intro-playing');
    words.forEach(word => { word.style.animation = 'none'; });
    void intro.offsetWidth;
    intro.classList.add('moh-intro-playing');
    words.forEach(word => { word.style.removeProperty('animation'); });
  });
  const CHURCH = 'debd20d7-ab61-490e-ab73-1d37b55cb389';
  const URL = 'https://tkiwlptybfmaduulovbg.supabase.co';
  let client, account, member, summary, configuration, course, units = [], attempts = [], active = false;
  let busy = false;
  document.documentElement.dataset.mohLive = 'true';
  const byId = id => document.getElementById(id);
  const say = text => { try { msg(text); } catch (_) { console.warn(text); } };
  const check = result => { if (result.error) throw result.error; return result.data; };
  const inform = (text, allowSignOut) => {
    screen('auth');
    byId('login').hidden = true;
    byId('auth-switch').hidden = true;
    byId('verify').hidden = false;
    const previous = byId('verified');
    if (previous) previous.hidden = true;
    byId('auth-title').textContent = 'CRC Potchefstroom';
    byId('auth-copy').textContent = 'Your ministry account';
    let label = byId('moh-live-status');
    if (!label) { label = document.createElement('p'); label.id = 'moh-live-status'; byId('verify').replaceChildren(label); }
    label.textContent = text;
    if (allowSignOut) {
      const btn = document.createElement('button');
      btn.className = 'outline wide'; btn.textContent = 'Sign out';
      btn.onclick = async () => { await signOut(); };
      byId('verify').append(btn);
    }
  };
  const recoveryRedirect = () => location.origin + location.pathname + '?live=1&recovery=1';
  let recoveryFormShown = false;
  function showPasswordRecovery() {
    if (recoveryFormShown) return;
    recoveryFormShown = true;
    byId('verify').replaceChildren();
    inform('Choose a new password for your ministry account.', false);
    const form = document.createElement('form');
    const passwordInput = label => {
      const field = document.createElement('label');
      field.textContent = label;
      const input = document.createElement('input');
      input.type = 'password';
      input.autocomplete = 'new-password';
      input.required = true;
      field.append(input);
      form.append(field);
      return input;
    };
    const password = passwordInput('New password');
    const confirm = passwordInput('Confirm new password');
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'primary wide';
    submit.textContent = 'Save new password';
    const status = document.createElement('p');
    status.setAttribute('role', 'status');
    form.append(submit, status);
    byId('verify').append(form);
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (password.value !== confirm.value) {
        status.textContent = 'Passwords do not match.';
        return;
      }
      submit.disabled = true;
      try {
        check(await client.auth.updateUser({ password: password.value }));
        form.remove();
        inform('Password updated. Continue to your ministry account.', false);
        const proceed = document.createElement('button');
        proceed.type = 'button';
        proceed.className = 'primary wide';
        proceed.textContent = 'Continue';
        proceed.onclick = () => location.replace(location.pathname + '?live=1');
        byId('verify').append(proceed);
      } catch (err) {
        status.textContent = err.message || 'Could not update your password.';
        submit.disabled = false;
      }
    });
  }
  const parseName = input => {
    const n = String(input || '').trim().replace(/\s+/g, ' ');
    const words = n.split(' ');
    return { first: words.shift() || 'Member', last: words.join(' ') };
  };
  let name = '', last = '', mode = 'signin';
  const state = {vote:null};
  const pages = ['home','academy','poll','profile','notifications','duties','attendance','areas','guide','events','uniform','calendar','feedback','team','leadership','trainees','seating','activation','notices'];
  const elem = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  const button = (text, action, cls) => {
    const control = elem('button', cls, text);
    control.type = 'button';
    control.onclick = action;
    return control;
  };
  function screen(id) {
    ['welcome','auth','app'].forEach(key => { byId(key).hidden = key !== id; });
    byId('jump').hidden = id === 'app'; document.querySelector('.mast').hidden = id === 'app'; byId('register').hidden = true;
  }
  function auth(nextMode) {
    mode = nextMode;
    const signup = mode === 'signup';
    const form = byId('login');
    form.hidden = false;
    form.elements.password.value = '';
    form.elements.confirm.value = '';
    form.elements.password.autocomplete = signup ? 'new-password' : 'current-password';
    form.elements.confirm.required = signup;
    byId('confirm-label').hidden = !signup;
    byId('auth-switch').hidden = false;
    byId('verify').hidden = true;
    document.querySelectorAll('#auth-switch [data-auth]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.auth===mode)));
    byId('entry-word').textContent = signup ? 'BELONG.' : 'SERVE.';
    byId('auth-title').textContent = signup ? 'Create your account' : 'Sign in';
    byId('auth-copy').textContent = 'CRC Potchefstroom';
    byId('auth-submit').textContent = signup ? 'Create account' : 'Sign in';
    screen('auth');
  }
  let statusTimer;
  function msg(text) {
    const status = byId('message');
    status.hidden = false; status.textContent = text;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => { status.textContent = ''; status.hidden = true; }, 3600);
  }
  let previousFocus;
  function setMenu(open, restoreFocus = true) {
    const sidebar = byId('sidebar');
    if (sidebar.hidden === !open) return;
    if (open) previousFocus = document.activeElement;
    sidebar.hidden = !open;
    sidebar.classList.toggle('open',open);
    byId('nav-scrim').hidden = !open;
    byId('open-nav').setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) byId('close-nav').focus();
    else if (restoreFocus) previousFocus?.focus();
  }
  function openModal(title) {
    const modal = byId('batch-modal');
    const body = byId('modal-body');
    body.replaceChildren(); body.append(elem('h2','',title));
    if (!modal.open) modal.showModal();
    return body;
  }
  function closeModal() { byId('batch-modal').close(); }
  function root57(id) {
    const root = byId(id + '-root');
    root.replaceChildren();
    return root;
  }
  function strip57(root, label, title, note) {
    root.append(elem('p','muted',label),elem('h1','',title),elem('p','muted',note));
  }
  function line57(root, title, text, control) {
    const row = elem('article','panel');
    row.append(elem('h2','',title),elem('p','',text));
    if (control) row.append(control);
    root.append(row);
  }
  function progress57(root, value) {
    const progress = elem('progress');
    progress.max = 100;
    progress.value = value;
    progress.setAttribute('aria-label','Assessment progress');
    root.append(progress);
  }
  let countdownTarget = null;
  function tickLiveCountdown() {
    const el = byId('live-countdown');
    if (!el) return;
    const remaining = countdownTarget === null ? NaN : countdownTarget - Date.now();
    el.hidden = !Number.isFinite(remaining) || remaining < 0;
    if (el.hidden) return;
    const minutes = Math.floor(remaining / 60000);
    byId('days').textContent = String(Math.floor(minutes / 1440)).padStart(2,'0');
    byId('hours').textContent = String(Math.floor(minutes / 60) % 24).padStart(2,'0');
    byId('minutes').textContent = String(minutes % 60).padStart(2,'0');
  }
  setInterval(tickLiveCountdown, 1000);
  function sanitizeDashboard() {
    byId('greeting').textContent = 'Welcome, ' + name + '.';
    byId('member-name').textContent = name + (last ? ' ' + last : '');
    const groupLabel = member.group_code?.toUpperCase() || 'No serving group assigned';
    byId('member-group').textContent = groupLabel;
    byId('membership').textContent = 'Home group: '+groupLabel;
    byId('profile-group').textContent = groupLabel;
    byId('profile-name').textContent = byId('member-name').textContent;
    const initials = (name.charAt(0) + last.charAt(0)).toUpperCase();
    byId('member-initials').textContent = initials;
    byId('profile-avatar').textContent = initials;
    byId('roles').textContent = summary.roles?.map(role=>role.label).filter(Boolean).join(' · ') || 'Member';
    byId('profile-since').textContent = '—'; byId('profile-service').textContent = member.group_code?.toUpperCase().startsWith('PM') ? 'PM' : member.group_code?.toUpperCase().startsWith('AM') ? 'AM' : '—';
    byId('sunday-date').textContent = new Date(sunday()+'T12:00:00+02:00').toLocaleDateString('en-ZA',{timeZone:'Africa/Johannesburg',weekday:'short',day:'numeric',month:'short'});
    byId('availability-status').textContent = state.vote || 'No availability response recorded for this Sunday.';
    const upcoming = summary.upcoming?.[0];
    byId('service-status').textContent = upcoming
      ? [upcoming.service_date, upcoming.code?.toUpperCase(), upcoming.arrival?.slice(0,5)].filter(Boolean).join(' · ')
      : 'No upcoming service is assigned to your team.';
    const arrival = upcoming?.arrival?.slice(0,5);
    const date = upcoming?.service_date;
    const valid = /^\d{4}-\d{2}-\d{2}$/.test(date || '') && /^\d{2}:\d{2}$/.test(arrival || '');
    byId('live-assignment').hidden = !valid;
    byId('live-service-code').textContent = upcoming?.code?.toUpperCase() || upcoming?.label || 'SERVICE';
    byId('live-arrival').textContent = valid ? arrival : '';
    countdownTarget = valid ? Date.parse(date + 'T' + arrival + ':00+02:00') : null;
    tickLiveCountdown();
    byId('poll-summary').textContent = state.vote || 'No availability response recorded for this Sunday.';
    const ready=byId('readiness-list'); ready.replaceChildren();
    const tasks=[['Confirm availability',state.vote || 'Awaiting your response',Boolean(state.vote),'poll'],['Sunday duties','Review assigned responsibilities',null,'duties'],['Academy','Review your training progress',null,'academy']];
    for(const [title,detail,done,route] of tasks){const b=button('',()=>page(route),'readiness-row');const led=elem('i','led '+(done?'green':done===false?'current':''),done?'✓':'•');const t=elem('span');t.append(elem('b','',title),elem('small','',detail));b.append(led,t,elem('span','','→'));ready.append(b);}
    byId('score').textContent=state.vote?'1/1':'0/1';byId('ring').style.setProperty('--progress',state.vote?'100%':'0%');
    byId('poll-cta').textContent=state.vote?'Review availability →':'Confirm availability →';
    const training=member.group_code?.toUpperCase().endsWith('IT');const division=member.group_code?.toUpperCase().includes('H')?'Hostess':'Usher';
    const home=byId('home');home.style.setProperty('--crc-member',training?'var(--crc-training)':division==='Hostess'?'var(--crc-hostess)':'var(--crc-usher)');
    home.style.setProperty('--ministry-photo',training?'var(--crc-training)':division==='Hostess'?'var(--crc-hostess)':'var(--crc-usher)');
    home.querySelector('.master-training')?.remove();
    if(training){const card=elem('section','master-training ra-panel');card.append(elem('p','eyebrow','YOUR TRAINING JOURNEY'),elem('h2','',division+' Academy'));const pic=elem('div','master-training-photo');pic.style.backgroundImage='var(--crc-training)';card.append(pic);const assessed=units.filter(u=>u.question_count>0);const passed=assessed.filter(completed).length;const p=elem('div','academy-progress');p.append(elem('h3','',assessed.length?passed+' of '+assessed.length+' assessments passed':'No published assessments yet'));if(assessed.length)progress57(p,100*passed/assessed.length);card.append(p,button('Continue learning →',()=>page('academy'),'primary wide'));const t=elem('div','master-redshirt');t.append(elem('strong','','Red shirt eligibility'),elem('p','muted','Six verified serving weeks required.'),button('View readiness',()=>page('uniform'),'outline wide'));card.append(t);home.querySelector('.dash-hero').after(card);}
    renderHistory(); renderBulletin();

  }
  function page(id) {
    if (!active || !pages.includes(id) || !routeAllowed(id)) return;
    setMenu(false, false);
    byId('work-title').textContent = titles[id] || id;
    window.scrollTo(0,0);
    for(const section of byId('home').parentElement.children) section.hidden=section.id!==id;
    document.querySelectorAll('#nav [data-page]').forEach(control=>{
      control.setAttribute('aria-current', control.dataset.page === id ? 'page' : 'false');
    });
    if (id === 'home' || id === 'profile') sanitizeDashboard();
    if (id === 'academy') {liveAcademy(); loadCourses().then(()=>{if(!byId('academy').hidden)liveAcademy();}).catch(e=>say(e.message));}
    if (id === 'notifications') liveNotifications();
    if (!['home','academy','poll','profile','notifications'].includes(id)) openModule(id);
  }
  async function signOut() {
    try {
      check(await client.auth.signOut());
      closeModal();
      location.replace(location.pathname);
    } catch (err) { say(err.message || 'Could not sign out'); }
  }
  async function loadCourses() {
    if (!member?.team_code) { course = null; units = []; attempts = []; return; }
    const team = (configuration.teams || []).find(t => t.code === member.team_code);
    const dept = team?.department_code;
    if (!dept) { course = null; units = []; attempts = []; return; }
    const rows = check(await client.from('moh16_course_versions').select('id,title,department_code,pass_mark,status').eq('church_id', CHURCH).eq('department_code', dept).eq('status', 'published').limit(1));
    course = rows?.[0] || null;
    if (!course) { units = []; attempts = []; return; }
    units = check(await client.from('moh16_course_units').select('id,title,ordinal,content,question_count,is_final').eq('church_id', CHURCH).eq('course_id', course.id).order('ordinal')) || [];
    attempts = check(await client.from('moh16_assessment_attempts').select('unit_id,passed,score,submitted_at').eq('church_id', CHURCH).eq('user_id', account.id)) || [];
  }
  function completed(unit) { return attempts.some(a => a.unit_id === unit.id && a.passed); }
  function lesson(unit) {
    const body = openModal(unit.title);
    const sections = Array.isArray(unit.content) ? unit.content : [];
    sections.forEach(section => {
      const details = document.createElement('details');
      details.className = 'guide57';
      const h = document.createElement('summary');
      h.textContent = section.heading || 'Lesson';
      details.append(h);
      if (section.text) details.append(elem('p', '', String(section.text)));
      (section.bullets || []).forEach(b => details.append(elem('p', '', '• ' + String(b))));
      body.append(details);
    });
    if (unit.question_count > 0) {
      body.append(button(completed(unit) ? 'Already passed' : 'Start knowledge check', () => { closeModal(); beginAssessment(unit); }, 'primary wide'));
      body.lastChild.disabled = completed(unit);
    }
  }
  async function beginAssessment(unit) {
    if (busy) return;
    busy = true;
    try {
      const res = check(await client.rpc('moh16_start_assessment', { p_church: CHURCH, p_unit: unit.id }));
      const qs = res?.questions || [];
      if (!qs.length) throw Error('No questions were returned.');
      const box = openModal('Knowledge check · ' + unit.title);
      const f = document.createElement('form');
      const selects = qs.map((q, i) => {
        const label = document.createElement('label');
        label.textContent = (i + 1) + '. ' + q.prompt;
        const s = document.createElement('select');
        s.required = true;
        s.append(new Option('Choose an answer', ''));
        (q.options || []).forEach((option, j) => s.append(new Option(String(option), String(j))));
        label.append(s); f.append(label);
        return s;
      });
      const submit = document.createElement('button');
      submit.type = 'submit'; submit.className = 'primary wide'; submit.textContent = 'Submit assessment';
      f.append(submit);
      f.onsubmit = async e => {
        e.preventDefault();
        if (busy) return;
        busy = true; submit.disabled = true;
        try {
          const answers = selects.map(s => Number(s.value));
          const result = check(await client.rpc('moh16_submit_assessment', { p_church: CHURCH, p_attempt: res.attempt_id, p_answers: answers }));
          closeModal();
          say((result.passed ? 'Passed' : 'Not passed') + ' · ' + result.score + '%');
          await loadCourses(); liveAcademy();
        } catch (err) { say(err.message || 'Assessment not saved'); }
        finally { busy = false; submit.disabled = false; }
      };
      box.append(f);
    } catch (err) { say(err.message || 'Assessment unavailable'); }
    finally { busy = false; }
  }
  function liveAcademy() {
    const root = root57('academy');
    const banner = elem('header','academy-hero');
    banner.style.display = 'block';
    banner.style.width = '100%';
    banner.append(elem('p','eyebrow','RED ARMY ACADEMY'),elem('h1','',course?.title || 'Your training'));
    root.append(banner);
    if (!course) {
      banner.append(elem('p','muted','No published course is assigned to your account yet.'));
      return;
    }
    const assessed = units.filter(unit=>unit.question_count>0);
    const passed = assessed.filter(completed).length;
    banner.append(elem('p','',''+passed+' of '+assessed.length+' assessments passed · Pass mark '+course.pass_mark+'%'));
    progress57(banner, assessed.length ? passed / assessed.length * 100 : 0);
    const next = assessed.find(unit=>!unit.is_final&&!completed(unit));
    const final = assessed.find(unit=>unit.is_final&&!completed(unit));
    const current = next || final;
    if (current) {
      const line = elem('article','panel academy-next');
      line.append(elem('p','eyebrow',next?'NEXT LESSON':'FINAL ASSESSMENT'),elem('h2','',current.title),
        button(next?'Continue training':'Open final assessment',()=>lesson(current),'primary'));
      root.append(line);
    }
    root.append(elem('h2','','Course modules'));
    const modules = elem('div','academy-modules');
    units.forEach((unit,index)=>{
      const passedUnit=completed(unit);
      const locked=unit.is_final&&!!next&&!passedUnit;
      const item=button('',()=>lesson(unit),'line57 module57');
      const title=elem('div');
      title.append(elem('b','',unit.title),elem('small','',passedUnit?'Passed':locked?'Complete the knowledge checks to unlock':unit.is_final?'Final assessment':unit.question_count?'Lesson and knowledge check':'Lesson'));
      item.disabled=locked;
      item.append(elem('div','num57',String(index+1).padStart(2,'0')),title);
      if (passedUnit) item.append(elem('span','done57','✓'));
      modules.append(item);
    });
    root.append(modules);
  }
  const sunday = date => {
    const d = date ? new Date(date + 'T12:00:00') : new Date();
    d.setDate(d.getDate() + (7 - d.getDay()) % 7);
    const year = d.getFullYear(), month = String(d.getMonth() + 1).padStart(2, '0'), day = String(d.getDate()).padStart(2, '0');
    return year + '-' + month + '-' + day;
  };
  async function loadVote(date) {
    const rows = check(await client.from('moh16_availability').select('service_code,choice,reason').eq('church_id', CHURCH).eq('user_id', account.id).eq('service_date', date));
    const am = rows?.find(x => x.service_code === 'am')?.choice === 'available';
    const pm = rows?.find(x => x.service_code === 'pm')?.choice === 'available';
    state.vote = am && pm ? 'Both services' : am ? 'AM service' : pm ? 'PM service' : rows?.length ? 'Not serving' : null;
    document.querySelectorAll('#poll-form [name=choice]').forEach(x => { x.checked = x.value === state.vote; });
    byId('reason-label').hidden = state.vote !== 'Not serving';
    byId('poll-form').elements.reason.value = state.vote === 'Not serving' ? rows?.find(row=>row.reason)?.reason || '' : '';
    byId('poll-form').elements.reason.required = state.vote === 'Not serving';
  }
  async function saveVote(e) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!active || busy) return;
    const f = new FormData(e.target), choice = String(f.get('choice') || '');
    const date = String(f.get('sunday') || sunday());
    const reason = String(f.get('reason') || '').trim();
    if (!['AM service', 'PM service', 'Both services', 'Not serving'].includes(choice)) return say('Choose your serving availability.');
    if (choice === 'Not serving' && !reason) return say('Please provide a reason.');
    if (new Date(date + 'T12:00:00').getDay() !== 0) return say('Select a Sunday.');
    const services = (configuration.services || []).map(x => x.code);
    const actions = ['am', 'pm'].filter(x => services.includes(x));
    if (!actions.length) return say('No Sunday services are configured.');
    busy = true;
    try {
      for (const code of actions) {
        const available = choice === 'Both services' || choice === (code === 'am' ? 'AM service' : 'PM service');
        check(await client.rpc('moh16_submit_availability', {
          p_church: CHURCH, p_service: code, p_date: date,
          p_choice: available ? 'available' : 'not_serving',
          p_reason: available ? '' : (reason || 'Serving the other Sunday service')
        }));
      }
      await loadVote(date);
      say('Your availability has been saved to Supabase.');
      page('home');
      sanitizeDashboard();
    } catch (err) { say('Availability not fully saved: ' + (err.message || 'Please retry')); }
    finally { busy = false; }
  }

  async function liveNotifications() {
    const root = root57('notifications');
    strip57(root, 'MINISTRY ALERTS', 'Notifications', 'Messages assigned to your authenticated account');
    const test = button('Send me a test alert', async () => {
      test.disabled = true;
      try {
        const created = check(await client.rpc('moh16_create_potch_test_notification'));
        say(created ? 'Test alert added to your inbox.' : 'You already created a test alert today.');
        await liveNotifications();
      } catch (err) {
        say(err.message || 'Could not create a test alert');
        test.disabled = false;
      }
    }, 'outline');
    // Test alerts omitted in production.
    try {
      const rows = check(await client.from('moh16_notifications')
        .select('id,title,body,kind,created_at,read_at')
        .eq('church_id', CHURCH).eq('user_id', account.id)
        .order('created_at', { ascending: false }).limit(50)) || [];
      if (!rows.length) {
        root.append(elem('p', 'muted', 'No ministry notifications yet.'));
        return;
      }
      rows.forEach(n => {
        const mark = n.read_at ? null : button('Mark read', async () => {
          try {
            check(await client.rpc('moh16_read_notification', { p_church: CHURCH, p_id: n.id }));
            await liveNotifications();
          } catch (err) { say(err.message || 'Could not mark notification as read'); }
        }, 'outline');
        line57(root, n.title || 'Ministry update', (n.body || '') + ' · ' + new Date(n.created_at).toLocaleDateString('en-ZA') + (n.read_at ? ' · Read' : ' · Unread'), mark);
      });
    } catch (err) { root.append(elem('p', 'muted', 'Notifications could not be loaded: ' + err.message)); }
  }
  function safeProfile() {
    const root = byId('profile');
    if (!root) return;
    byId('edit-profile').onclick = () => {
      const modal = openModal('Edit display name');
      const label = document.createElement('label');
      label.textContent = 'Full name';
      const input = document.createElement('input');
      input.required = true; input.maxLength = 120;
      input.value = name + (last ? ' ' + last : '');
      label.append(input);
      const form = document.createElement('form');
      const submit = document.createElement('button');
      submit.className = 'primary wide'; submit.textContent = 'Save name'; submit.type = 'submit';
      form.append(label, submit);
      form.onsubmit = async e => {
        e.preventDefault();
        if (busy) return;
        const v = input.value.trim();
        if (v.length < 2) return say('Enter your full name.');
        busy = true; submit.disabled = true;
        try {
          check(await client.rpc('moh16_save_identity', { p_name: v }));
          const parsed = parseName(v);
          name = parsed.first; last = parsed.last;
          summary.display_name = v;
          closeModal(); sanitizeDashboard();
          say('Name saved in Supabase.');
        } catch (err) { say(err.message || 'Could not update your name'); }
        finally { busy = false; submit.disabled = false; }
      };
      modal.append(form);
    };
    byId('edit-account').onclick = () => {
      const modal = openModal('Account settings');
      modal.append(elem('p', 'muted', 'Signed in as ' + account.email));
      modal.append(button('Send password reset email', async () => {
        try { check(await client.auth.resetPasswordForEmail(account.email, { redirectTo: recoveryRedirect() })); say('Password reset email requested.'); }
        catch (err) { say(err.message || 'Could not request reset'); }
      }, 'outline wide'));
      modal.append(button('Sign out', signOut, 'outline wide'));
    };
    if (!byId('manage-own-account')) {
      const panel=elem('div','b-flow');panel.id='manage-own-account';
      panel.style.cssText='margin-top:24px;padding:20px;border:1px solid var(--line);border-radius:16px';
      panel.append(elem('p','eyebrow','ACCOUNT SETTINGS'),elem('h2','','Manage account'),elem('p','muted','Permanently delete your account and personal ministry records. This cannot be undone. Leadership accounts or shared record dependencies may require administrator assistance.'));
      const remove=button('Delete my account',()=>{
        const modal=openModal('Delete your account?');
        modal.append(elem('p','muted','Your account and personal ministry records will be permanently removed. Shared ministry configuration will be preserved.'));
        const form=document.createElement('form');
        const password=document.createElement('input');password.type='password';password.required=true;password.autocomplete='current-password';
        const confirm=document.createElement('input');confirm.required=true;confirm.autocomplete='off';confirm.placeholder='DELETE';
        const submit=elem('button','primary wide','Permanently delete account');submit.type='submit';submit.disabled=true;
        const status=elem('p','muted');status.setAttribute('role','status');
        const validate=()=>{submit.disabled=confirm.value!=='DELETE'||!password.value;};
        password.oninput=validate;confirm.oninput=validate;
        form.append(field('Confirm your password',password),field('Type DELETE to confirm',confirm),submit,button('Cancel',closeModal,'outline wide'),status);
        modal.append(form);
        form.onsubmit=async e=>{
          e.preventDefault();if(submit.disabled||busy)return;busy=true;submit.disabled=true;status.textContent='Verifying your account…';
          try{
            const result=await client.functions.invoke('delete-own-account',{body:{password:password.value,confirmation:confirm.value}});
            password.value='';
            if(result.error){let detail;try{detail=await result.error.context?.json();}catch(_){}throw Error(detail?.error||result.error.message);}
            if(result.data?.deleted!==true)throw Error('Deletion was not confirmed.');
            active=false;try{await client.auth.signOut({scope:'local'});}catch(_){}
            location.replace(location.pathname+'?account-deleted=1');
          }catch(err){status.textContent=err.message||'Account deletion failed.';validate();}finally{busy=false;}
        };
      },'outline wide');remove.style.cssText='border-color:#ef4564;color:#ff7089';panel.append(remove);root.append(panel);
    }
    if (byId('show-achievement')) byId('show-achievement').onclick = () => page('academy');
  }


  const rpc = async (name,args)=>check(await client.rpc('moh16_'+name,args));
  const churchRows=(name,columns)=>client.from('moh16_'+name).select(columns).eq('church_id',CHURCH);
  const formatDate=date=>new Date(date.length===10?date+'T12:00:00+02:00':date).toLocaleString('en-ZA',{timeZone:'Africa/Johannesburg',dateStyle:'medium'});
  const localSunday=()=>sunday();
  const input=(type,value)=>{const el=document.createElement('input');el.type=type;el.value=value||'';return el;};
  const field=(title,control)=>{const label=elem('label','',title);label.append(control);return label;};
  const titles={home:'Dashboard',poll:'Sunday poll',academy:'Academy',notifications:'Alerts',profile:'My profile',duties:'Sunday duties',attendance:'Attendance',areas:'Areas & rotations',guide:'Serving guide',events:'Ministry events',uniform:'Uniforms',calendar:'Service calendar',feedback:'Feedback',team:'Team directory',leadership:'Leadership',trainees:'Trainee management',seating:'Altar seating',activation:'Leadership activation',notices:'Send notice'};
  const canPublish=()=>Boolean(summary?.administrator||summary?.roles?.some(r=>r.permissions?.includes('announcements.publish')));
  const isLeader=()=>Boolean(summary?.administrator||summary?.roles?.some(r=>/leader|head usher|head hostess|pastor/i.test(r.label||'')));
  const routeAllowed=route=>!['leadership','trainees','seating','activation','notices'].includes(route)|| (route==='notices'?canPublish():isLeader());
  function configureNavigation(){
    const nav=byId('nav');const sign=byId('sign-out');
    for(const route of ['calendar','events','uniform'])if(!nav.querySelector('[data-page="'+route+'"]')){const b=button(titles[route],()=>page(route));b.dataset.page=route;nav.insertBefore(b,sign);}
    for(const route of ['calendar','uniform'])if(!byId(route)){const section=elem('section','batch-page');section.id=route;section.hidden=true;byId('home').parentElement.append(section);}
    for(const b of nav.querySelectorAll('[data-page]'))b.hidden=!routeAllowed(b.dataset.page);
    if(member.group_code?.toUpperCase().endsWith('IT')){const home=nav.querySelector('[data-page="home"]'),academy=nav.querySelector('[data-page="academy"]');home?.after(academy);}
  }
  function configurePoll(){
    const now=new Date(); const date=sunday();const deadline=new Date(date+'T12:00:00+02:00');deadline.setUTCDate(deadline.getUTCDate()-3);
    byId('poll-countdown').textContent='Sunday availability';byId('poll-window').textContent=now<deadline?'OPEN':'CLOSED';byId('poll-confirm').disabled=now>=deadline;
    const configured=(configuration.services||[]).map(s=>s.code);for(const r of byId('poll-form').querySelectorAll('[name="choice"]')){const available=r.value==='AM service'?configured.includes('am'):r.value==='PM service'?configured.includes('pm'):r.value==='Both services'?configured.includes('am')&&configured.includes('pm'):true;r.disabled=!available;r.closest('label').hidden=!available;}
  }
  async function renderHistory(){
    try{const rows=check(await churchRows('attendance','service_date,service_code,status').eq('user_id',account.id).order('service_date',{ascending:false}).limit(104))||[];
      const days=new Map();for(const r of rows){const s=r.status==='served'||r.status==='present';days.set(r.service_date,Boolean(days.get(r.service_date)||s));}
      const recent=[...days].slice(0,5).reverse();const served=recent.filter(x=>x[1]).length;let streak=0;for(const x of [...days]){if(!x[1])break;streak++;}
      byId('served-ratio').textContent=recent.length?served+'/'+recent.length:'—';byId('served-percent').textContent=recent.length?Math.round(100*served/recent.length)+'%':'—';byId('served-streak').textContent=days.size?String(streak):'—';
      const chart=byId('week-chart');chart.replaceChildren();for(const [date,served] of recent){const control=button('',()=>byId('week-detail').textContent=formatDate(date)+' · '+(served?'Served':'Not recorded as served'),'week '+(served?'served':'missed'));const bar=elem('span','bar');bar.append(elem('i','',served?'✓':'–'));control.append(bar,elem('b','',formatDate(date)),elem('small','',served?'Served':'Not served'));chart.append(control);}
      byId('week-detail').textContent=recent.length?'Select a recorded Sunday.':'Your verified serving history will appear here.';
    }catch(e){byId('week-detail').textContent='Attendance history could not be loaded.';}
  }
  async function renderBulletin(){const mount=byId('live-bulletin');if(!mount)return;try{const rows=check(await churchRows('notifications','title,body').eq('user_id',account.id).order('created_at',{ascending:false}).limit(2))||[];mount.replaceChildren();if(!rows.length)mount.append(elem('p','muted','No ministry updates yet.'));for(const row of rows){const d=elem('div','dash-item');d.append(elem('strong','',row.title),elem('small','',row.body));mount.append(d);}}catch(e){mount.textContent='Ministry updates could not be loaded.';}}
  async function openModule(route){
    if(!routeAllowed(route))return;const section=byId(route);if(!section)return;
    let mount=section.querySelector('.moh-live-module');
    if(!mount){for(const child of section.children)child.hidden=true;mount=elem('div','moh-live-module');section.append(mount);}
    mount.replaceChildren(elem('p','eyebrow','CRC POTCHEFSTROOM'),elem('h2','',titles[route]||route));
    const content=elem('div','b-flow');mount.append(content);
    const live=['attendance','duties','areas','guide','events','uniform','calendar','notices'];
    if(!live.includes(route)){content.append(elem('p','muted','This workflow is not connected to verified ministry records yet. No changes can be made here.'));return;}
    if(route==='uniform'&&member.group_code?.toUpperCase().endsWith('IT')){content.append(elem('p','muted','Uniform ordering requires six verified serving weeks. Eligibility is subject to ministry confirmation.'));return;}
    try{await renderModule(route,content);}catch(e){content.append(elem('p','muted',e.message||'Unable to load verified information.'));}
  }
  function moduleForm(root, fields, label, submit) {
    const form = document.createElement('form');
    const save = elem('button', 'primary wide', label);
    save.type = 'submit';
    const status = elem('p', 'muted');
    status.setAttribute('role', 'status');
    form.append(...fields, save, status);
    form.onsubmit = async event => {
      event.preventDefault();
      save.disabled = true;
      status.textContent = '';
      try { status.textContent = await submit(form); }
      catch (error) { status.textContent = error.message; }
      finally { save.disabled = false; }
    };
    root.append(form);
    return form;
  }

  async function renderPoll(root) {
    const date = input('date', localSunday());
    date.required = true;
    const reason = document.createElement('textarea');
    const options = (configuration.services || []).map(service => {
      const choice = document.createElement('select');
      choice.add(new Option('Leave unchanged', ''));
      choice.add(new Option('Available', 'available'));
      choice.add(new Option('Not serving', 'not_serving'));
      return { service, choice };
    });
    const form = moduleForm(root, [field('Sunday', date),
      ...options.map(({ service, choice }) => field(service.label, choice)),
      field('Reason for not serving', reason)], 'Save availability', async () => {
      if (new Date(date.value + 'T12:00:00Z').getUTCDay() !== 0) throw Error('Select a Sunday.');
      const votes = options.filter(({ choice }) => choice.value).map(({ service, choice }) => ({
        service: service.code,
        choice: choice.value,
        reason: choice.value === 'not_serving' ? reason.value.trim() : ''
      }));
      if (!votes.length || votes.some(vote => vote.choice === 'not_serving' && !vote.reason)) {
        throw Error('Choose availability and give a reason for any service you cannot attend.');
      }
      await rpc('submit_sunday_availability', { p_church: CHURCH, p_date: date.value, p_votes: votes });
      return 'Availability saved.';
    });
    async function loadVote() {
      const requested = date.value;
      const save = form.querySelector('button');
      save.disabled = true;
      try {
        const rows = check(await churchRows('availability', 'service_code,choice,reason')
          .eq('user_id', account.id).eq('service_date', requested));
        if (date.value !== requested) return;
        for (const { service, choice } of options) choice.value = rows.find(row => row.service_code === service.code)?.choice || '';
        reason.value = rows.find(row => row.reason)?.reason || '';
      } catch (error) { if (date.value === requested) form.lastElementChild.textContent = error.message; }
      finally { if (date.value === requested) save.disabled = false; }
    }
    date.onchange = loadVote;
    await loadVote();
  }

  function publishNotice(root) {
    const title = input('text', '');
    title.required = true;
    title.maxLength = 200;
    const body = document.createElement('textarea');
    body.required = true;
    body.maxLength = 4000;
    const team = document.createElement('select');
    team.add(new Option('Entire campus', ''));
    for (const item of configuration.teams || []) team.add(new Option(item.label || item.code, item.code));
    const groupSelect = document.createElement('select');
    const setGroups = () => {
      groupSelect.replaceChildren(new Option('All groups in selected audience', ''));
      for (const item of configuration.groups || []) {
        if (item.team_code === team.value) groupSelect.add(new Option(item.label || item.code, item.code));
      }
    };
    team.onchange = setGroups;
    setGroups();
    moduleForm(root, [field('Title', title), field('Message', body),
      field('Team', team), field('Group', groupSelect)], 'Send announcement', async form => {
      if (!title.value.trim() || !body.value.trim()) throw Error('Enter a title and message.');
      await rpc('publish_announcement', {
        p_church: CHURCH, p_title: title.value.trim(), p_body: body.value.trim(),
        p_team: team.value || null, p_group: groupSelect.value || null
      });
      form.reset();
      setGroups();
      return 'Announcement sent to the selected audience.';
    });
  }

  function showRows(root, rows, render, empty) {
    if (!rows.length) root.append(elem('p', 'muted', empty));
    for (const row of rows) render(row);
  }

  async function renderModule(route, root) {
    if (route === 'poll') return renderPoll(root);
    if (route === 'notices') return publishNotice(root);
    if (route === 'calendar') {
      return showRows(root, summary.upcoming || [], service => line57(root, service.label,
        formatDate(service.service_date) + ' · Starts ' + service.starts.slice(0, 5)), 'No services scheduled for the next week.');
    }
    if (route === 'attendance') {
      const rows = check(await churchRows('attendance', 'service_date,service_code,status')
        .eq('user_id', account.id).order('service_date', { ascending: false }).limit(52));
      return showRows(root, rows, row => line57(root, formatDate(row.service_date),
        row.service_code.toUpperCase() + ' · ' + row.status.replaceAll('_', ' ')), 'No attendance recorded yet.');
    }
    if (route === 'areas') {
      const date = input('date', localSunday());
      date.required = true;
      const service = document.createElement('select');
      for (const item of configuration.services || []) service.add(new Option(item.label, item.code));
      const schedule = elem('div');
      moduleForm(root, [field('Date', date), field('Service', service)], 'View areas', async () => {
        const rows = await rpc('area_schedule', { p_church: CHURCH, p_service: service.value, p_date: date.value });
        schedule.replaceChildren();
        showRows(schedule, Array.isArray(rows) ? rows : rows?.assignments || [], row => line57(schedule,
          row.area_label || row.area_name || row.area_code, row.group_label || row.group_code || ''),
          'No published area assignments for this service.');
        return '';
      });
      root.append(schedule);
      return;
    }
    if (route === 'duties') {
      const rows = check(await churchRows('duty_tasks', 'id,title,description,service_date,service_code,completed_at')
        .gte('service_date', localSunday()).order('service_date').limit(50));
      return showRows(root, rows, row => line57(root, row.title,
        [formatDate(row.service_date), row.service_code.toUpperCase(), row.description,
          row.completed_at ? 'Completed' : ''].filter(Boolean).join(' · ')), 'No upcoming duties are assigned.');
    }
    if (route === 'guide') {
      const rows = check(await churchRows('guide_versions', 'code,title,content,version').eq('status', 'published')
        .order('code').order('version', { ascending: false }));
      const latest = rows.filter((row, index) => index === 0 || rows[index - 1].code !== row.code);
      return showRows(root, latest, row => {
        const details = document.createElement('details');
        details.className = 'guide57';
        details.append(elem('summary', '', row.title));
        const sections = Array.isArray(row.content) ? row.content : row.content?.sections || [];
        for (const section of sections) {
          if (section.heading) details.append(elem('h3', '', section.heading));
          if (section.text) details.append(elem('p', '', section.text));
          for (const item of section.bullets || []) details.append(elem('p', '', '• ' + item));
        }
        root.append(details);
      }, 'No serving guide has been published.');
    }
    if (route === 'events') {
      const rows = check(await churchRows('event_sessions', 'id,title,starts_at,deadline,status')
        .eq('status', 'published').gte('starts_at', new Date().toISOString()).order('starts_at').limit(30));
      return showRows(root, rows, row => line57(root, row.title, formatDate(row.starts_at),
        button('Respond', () => respondToEvent(row), 'outline')), 'No upcoming events are available.');
    }
    if (route === 'uniform') return renderUniforms(root);
  }

  function respondToEvent(row) {
    const modal = openModal(row.title);
    const choice = document.createElement('select');
    choice.add(new Option('Available', 'available'));
    choice.add(new Option('Decline', 'declined'));
    const reason = document.createElement('textarea');
    moduleForm(modal, [field('Response', choice), field('Reason', reason)], 'Save response', async () => {
      await rpc('respond_event', {
        p_church: CHURCH, p_session: row.id, p_choice: choice.value, p_arrival: null, p_reason: reason.value.trim()
      });
      return 'Response saved.';
    });
  }

  async function renderUniforms(root) {
    const rows = check(await churchRows('uniform_campaigns', 'id,title,closes_at,instructions,status').order('closes_at', { ascending: false }));
    showRows(root, rows, row => line57(root, row.title,
      [row.status, row.closes_at && formatDate(row.closes_at), row.instructions].filter(Boolean).join(' · ')),
    'No uniform campaigns are available.');
  }

  async function enter(user) {
    if (!user) { active = false; screen('welcome'); return; }
    account = user;
    const memberships = check(await client.from('moh16_memberships').select('church_id,access_level,active').eq('church_id', CHURCH).eq('user_id', user.id).eq('active', true).limit(1));
    if (!memberships?.length) {
      active = false;
      byId('verify').replaceChildren();
      inform('Choose your current ministry position.', true);
      const panel=byId('verify'), form=document.createElement('form');
      byId('entry-word').textContent='BELONG.';
      byId('auth-title').textContent='Find your place.';
      const selectField=(title,options)=>{const label=elem('label','',title),select=document.createElement('select');select.required=true;select.append(new Option('Select…',''));for(const [value,text] of options)select.append(new Option(text,value));label.append(select);form.append(label);return {label,select};};
      const fullName=elem('label','','Full name'),nameInput=document.createElement('input');nameInput.required=true;nameInput.maxLength=120;nameInput.autocomplete='name';fullName.append(nameInput);form.append(fullName);
      const position=selectField('Current ministry position',[['trainee','Trainee'],['member','Existing member'],['leader','Leadership']]);
      const division=selectField('Division',[['usher','Usher'],['hostess','Hostess']]);
      const service=selectField('Service',[['am','AM'],['pm','PM']]);
      const group=selectField('Serving group',[]);
      const role=selectField('Leadership position',[['ministry-leader','Ministry Leader'],['head-usher','Head Usher'],['head-hostess','Head Hostess'],['service-leader','Service Leader'],['group-leader','Group Leader'],['trainee-leader','Trainee Leader'],['pastor','Pastor'],['uniform-coordinator','Uniform Coordinator']]);
      const codeLabel=elem('label','','Leadership activation code'),code=document.createElement('input');code.autocomplete='off';codeLabel.append(code);form.append(codeLabel);
      const submit=elem('button','primary wide','Continue'),status=elem('p','muted');submit.type='submit';status.setAttribute('role','status');form.append(submit,status);panel.prepend(form);
      let groups=[];
      const show=(field,visible)=>{field.label.hidden=!visible;field.select.disabled=!visible;field.select.required=visible;};
      function refresh(){
        const p=position.select.value, leadership=p==='leader', selected=role.select.value, scoped=leadership&&!['ministry-leader','pastor','uniform-coordinator',''].includes(selected);
        show(role,leadership);show(division,Boolean(p)&&(!leadership||scoped));show(service,Boolean(p)&&(!leadership||scoped));
        if(leadership&&selected==='head-usher')division.select.value='usher';
        if(leadership&&selected==='head-hostess')division.select.value='hostess';
        const options=groups.filter(g=>g.team_code===service.select.value+'-'+division.select.value&&g.training===(p==='trainee'||(leadership&&selected==='trainee-leader')));
        const prior=group.select.value;group.select.replaceChildren(new Option('Select your group',''));for(const g of options)group.select.append(new Option(g.label,g.code));if(options.some(g=>g.code===prior))group.select.value=prior;
        show(group,p==='member'||(leadership&&['service-leader','group-leader','trainee-leader'].includes(selected)));
        codeLabel.hidden=!leadership;code.disabled=!leadership;code.required=leadership;
        if(leadership){status.textContent='Leadership activation requires a verified appointment from your ministry administrator. No role is granted by selection alone.';}else status.textContent='';
      }
      for(const x of [position,division,service,role])x.select.addEventListener('change',refresh);
      refresh();
      try{groups=check(await client.rpc('moh16_potch_registration_groups'))||[];refresh();}catch(err){status.textContent=err.message;submit.disabled=true;}
      form.addEventListener('submit',async event=>{
        event.preventDefault();submit.disabled=true;
        try{
          const p=position.select.value;
          if(p==='leader')throw Error('Leadership code redemption is not connected to the current ministry database yet. Contact your administrator; your account has not been assigned as a trainee.');
          const chosen=p==='trainee'?groups.find(g=>g.training&&g.team_code===service.select.value+'-'+division.select.value):groups.find(g=>!g.training&&g.code===group.select.value&&g.team_code===service.select.value+'-'+division.select.value);
          if(!chosen)throw Error('Choose a valid serving group.');
          check(await client.rpc('moh16_self_register_potch',{p_group:chosen.code}));
          check(await client.rpc('moh16_save_identity',{p_name:nameInput.value.trim()}));
          await enter(user);if(p==='trainee')page('academy');form.remove();
        }catch(err){status.textContent=err.message||'Registration failed.';submit.disabled=false;}
      });
      return;
    }
    summary = check(await client.rpc('moh16_dashboard', { p_church: CHURCH }));
    configuration = check(await client.rpc('moh16_get_configuration', { p_church: CHURCH }));
    if (!summary || !configuration) throw Error('Church data could not be loaded.');
    const identity = check(await client.from('moh16_identities').select('display_name').eq('user_id', user.id).maybeSingle());
    const displayed = identity?.display_name || summary.display_name || user.email?.split('@')[0] || 'Member';
    const parsed = parseName(displayed);
    member = summary.placement || {};
    name = parsed.first; last = parsed.last;
    state.vote = null;
    const date = sunday();
    byId('poll-form').elements.sunday.value = date;
    byId('poll-date').textContent = date; configurePoll(); configureNavigation();
    await Promise.allSettled([loadCourses(), loadVote(date)]);
    active = true;
    screen('app');
    page('home');
    safeProfile();
  }
  async function submitCredentials(e) {
    e.preventDefault(); e.stopImmediatePropagation();
    if (!client || busy) return say('Connection is still loading.');
    const f = e.target, email = String(f.elements.email.value || '').trim(), password = f.elements.password.value;
    busy = true; byId('auth-submit').disabled = true;
    try {
      if (mode === 'signup') {
        if (password !== f.elements.confirm.value) return say('Passwords do not match.');
        const result = check(await client.auth.signUp({ email, password, options: { emailRedirectTo: location.origin + location.pathname + '?live=1' } }));
        if (result?.session) await enter(result.user);
        else inform('Account created. Confirm your email, then sign in to choose your ministry position.', false);
      } else {
        const result = check(await client.auth.signInWithPassword({ email, password }));
        await enter(result.user);
      }
    } catch (err) { say(err.message || 'Unable to sign in'); }
    finally { busy = false; byId('auth-submit').disabled = false; }
  }
  let started = false;
  async function start() {
    if (started) return;
    started = true;
    const login = byId('login');
    login.elements.email.value = ''; login.elements.password.value = ''; login.elements.confirm.value = '';
    login.addEventListener('submit', submitCredentials, true);
    document.querySelectorAll('[data-auth]').forEach(control=>{ control.onclick=()=>auth(control.dataset.auth); });
    document.querySelectorAll('[data-page]').forEach(control=>{ control.onclick=()=>page(control.dataset.page); });
    byId('sign-out').onclick = signOut; byId('brand').onclick=e=>{e.preventDefault(); if(active)page('home');else screen('welcome');};
    byId('open-nav').onclick = () => setMenu(true);
    byId('close-nav').onclick = () => setMenu(false);
    byId('nav-scrim').onclick = () => setMenu(false);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !byId('sidebar').hidden) setMenu(false);
    });
    document.querySelectorAll('[data-peek]').forEach(control => {
      control.onclick = () => {
        const field = control.previousElementSibling;
        field.type = field.type === 'password' ? 'text' : 'password';
        control.textContent = field.type === 'password' ? 'Show' : 'Hide';
      };
    });
    byId('back-home').onclick = () => screen(active ? 'app' : 'welcome');
    byId('modal-close').onclick = closeModal;
    byId('poll-form').addEventListener('submit', saveVote); document.querySelectorAll('#reason-options button').forEach(b=>b.onclick=()=>{byId('poll-form').elements.reason.value=b.textContent;});
    byId('poll-form').addEventListener('change',()=>{
      const unavailable=byId('poll-form').elements.choice.value === 'Not serving';
      byId('reason-label').hidden=!unavailable;
      byId('poll-form').elements.reason.required=unavailable;
    });
    byId('jump').onclick = () => auth('signin');
    byId('jump').textContent = 'Sign in ↗';
    byId('jump').setAttribute('aria-label', 'Sign in to the live ministry workspace');
    byId('forgot').onclick = async () => {
      const email = String(login.elements.email.value || '').trim();
      if (!email) return say('Enter your email address first.');
      try { check(await client.auth.resetPasswordForEmail(email, { redirectTo: recoveryRedirect() })); say('If your account exists, a password reset email will arrive.'); }
      catch (err) { say(err.message || 'Password reset unavailable'); }
    };
    try {
      let mod;
      try { mod = await import('https://esm.sh/@supabase/supabase-js@2.110.0'); }
      catch (_) { mod = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.110.0/+esm'); }
      client = mod.createClient(URL, "sb_publishable_k8PRKFpCTvh9qU5q4GOv2Q_coh9uu69", {
        auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
      });
        const recoveryRequested = new URLSearchParams(location.search).get('recovery') === '1' ||
        new URLSearchParams(location.hash.slice(1)).get('type') === 'recovery';
      let recoveryEvent = false;
      client.auth.onAuthStateChange(event => {
        if (event !== 'PASSWORD_RECOVERY') return;
        recoveryEvent = true;
        showPasswordRecovery();
      });
      if (recoveryRequested) {
        await client.auth.getSession();
        if (!recoveryEvent) {
          inform('This password reset link is invalid or expired.', false);
          const retry = document.createElement('button');
          retry.type = 'button';
          retry.className = 'outline wide';
          retry.textContent = 'Return to sign-in';
          retry.onclick = () => location.replace(location.pathname + '?live=1');
          byId('verify').append(retry);
        }
        return;
      }
      const result = await client.auth.getUser();
      if (recoveryEvent) return;
      if (result.data?.user) await enter(result.data.user);
      else {screen('welcome');if(new URLSearchParams(location.search).get('account-deleted')==='1')say('Your account has been deleted.');}
    } catch (err) { inform('Live connection unavailable: ' + (err.message || 'Check the site configuration.'), false); }
  }
  window.addEventListener('DOMContentLoaded', start, { once: true });
  if (document.readyState !== 'loading') start();
})();
