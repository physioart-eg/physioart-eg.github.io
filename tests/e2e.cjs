const { chromium, devices } = require('playwright');
const BASE = process.argv[2] || 'http://localhost:4173/advisor/';
const OUT = process.env.E2E_OUT || '.';
const results = [];
const ok = (name, cond, extra='') => { results.push(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`); };
(async () => {
  const browser = await chromium.launch({ proxy: { server: process.env.https_proxy, bypass: 'localhost,127.0.0.1' } });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));

  // Home
  await page.goto(BASE, { waitUntil: 'networkidle' });
  ok('home: hero title', await page.getByText('ابدأ رحلتك لفهم جسمك').first().isVisible());
  ok('home: dir=rtl', (await page.getAttribute('html', 'dir')) === 'rtl');
  await page.waitForSelector('text=كل الخدمات (13)', { timeout: 10000 }).then(() => ok('home: services loaded from Supabase (13)', true)).catch(() => ok('home: services loaded', false));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  ok('home: no horizontal overflow on mobile', !overflow);
  await page.screenshot({ path: `${OUT}/01-home.png`, fullPage: false });

  // Wizard validation
  await page.goto(BASE + '#/analyze', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'التالي' }).click();
  ok('wizard: validation errors shown on empty step 1', await page.getByText('اكتبي اسمك').isVisible());
  await page.getByLabel('الاسم').fill('منى');
  await page.getByLabel('السن').fill('٣٢'); // Arabic digits
  await page.getByLabel('الوزن (كجم)').fill('84');
  await page.getByLabel('الطول (سم)').fill('162');
  await page.screenshot({ path: `${OUT}/02-wizard-step1.png` });
  await page.getByRole('button', { name: 'التالي' }).click();
  ok('wizard: step 2 reached (Arabic digits accepted)', await page.getByText('هل يوجد حمل أو رضاعة؟').isVisible());
  await page.getByRole('button', { name: 'التالي' }).click();
  await page.getByRole('radio', { name: /نشاط خفيف/ }).click();
  await page.getByRole('button', { name: 'التالي' }).click();
  await page.getByRole('checkbox', { name: 'تقليل محيط البطن' }).click();
  await page.getByRole('checkbox', { name: 'الميزوثيرابي' }).click();
  await page.getByLabel('الوزن المستهدف (اختياري)').fill('70');
  await page.getByLabel('المدة المرغوبة (اختياري)').fill('8');
  await page.getByRole('button', { name: 'اعرضي تقريري' }).click();
  await page.waitForURL(/#\/report/); await page.waitForSelector('text=مؤشر كتلة الجسم (BMI)');
  // expected: BMI 84/1.62^2 = 32.0 ; BMR = 840+1012.5-160-161 = 1531.5 ; TDEE = 1531.5*1.375 = 2105.8 -> 2106
  const body = await page.textContent('body');
  ok('report: BMI 32 shown', /٣٢|32/.test(body) && body.includes('سمنة درجة أولى'));
  ok('report: BMR 1,532 shown', body.includes('١٬٥٣٢') || body.includes('1,532') || body.includes('1532'));
  ok('report: TDEE 2,106 shown', body.includes('٢٬١٠٦') || body.includes('2,106') || body.includes('2106'));
  ok('report: unsafe pace warning (14kg in 8 weeks)', body.includes('أسرع من المعدل الآمن'));
  ok('report: recommendations include mesotherapy w/ assessment', body.includes('الميزوثيرابي') && body.includes('يحتاج تقييم'));
  ok('report: URL has no health data', !page.url().includes('84') && !page.url().includes('162'));
  await page.screenshot({ path: `${OUT}/03-report.png`, fullPage: true });

  // Safety: pregnancy blocks calorie range
  await page.goto(BASE + '#/analyze', { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: 'التالي' }).click();
  await page.getByRole('radiogroup').first().getByRole('radio', { name: 'نعم' }).click();
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'التالي' }).click();
  await page.getByRole('button', { name: 'اعرضي تقريري' }).click();
  await page.waitForURL(/#\/report/); await page.waitForSelector('text=مؤشر كتلة الجسم (BMI)');
  const b2 = await page.textContent('body');
  ok('safety: pregnancy → no calorie range + specialist notice', b2.includes('محتاجين تقييم مختص قبل أي توصية') && !b2.includes('النطاق المبدئي'));

  // Services + InBody compare
  await page.goto(BASE + '#/services/inbody', { waitUntil: 'networkidle' });
  await page.waitForSelector('text=قارني نتيجتين InBody');
  const w = page.getByLabel('الوزن (كجم)');
  await w.nth(0).fill('80'); await w.nth(1).fill('77.5');
  await page.getByLabel('نسبة الدهون (%)').nth(0).fill('38'); await page.getByLabel('نسبة الدهون (%)').nth(1).fill('35');
  await page.getByRole('button', { name: 'قارني' }).click();
  ok('inbody: comparison computes -2.5 kg', (await page.textContent('table')).includes('-٢٫٥') || (await page.textContent('table')).includes('-2.5'));
  await page.screenshot({ path: `${OUT}/04-inbody.png`, fullPage: false });
  await page.goto(BASE + '#/services/mounjaro', { waitUntil: 'networkidle' });
  await page.waitForSelector('text=التحذيرات والموانع');
  ok('mounjaro page: no-dose disclaimer', (await page.textContent('body')).includes('لا يصف الدواء ولا يقترح جرعات'));
  await page.goto(BASE + '#/services/radium', { waitUntil: 'networkidle' });
  await page.waitForSelector('text=تفاصيل الخدمة دي بتتجهز');
  ok('radium: honest awaiting-content state', true);

  // Booking: validation, then real submit, then delete via my-data
  await page.goto(BASE + '#/booking?service=inbody', { waitUntil: 'networkidle' });
  await page.waitForSelector('select >> nth=1');
  await page.getByRole('button', { name: 'إرسال طلب الحجز' }).click();
  ok('booking: validation blocks empty submit', await page.getByText('رقم موبايل مصري صحيح').isVisible());
  await page.waitForSelector('text=المواعيد غير نهائية'); ok('booking: unconfirmed schedule warning shown', true);
  await page.getByLabel('رقم الموبايل').fill('01000000000');
  await page.getByLabel('الفرع').selectOption({ label: 'حلوان' });
  await page.getByLabel('الموعد المفضل').fill('اختبار آلي — يُحذف');
  await page.getByText('قرأت وأوافق على').click();
  await page.screenshot({ path: `${OUT}/05-booking.png`, fullPage: true });
  await page.getByRole('button', { name: 'إرسال طلب الحجز' }).click();
  await page.waitForSelector('text=طلبك وصل', { timeout: 15000 }).then(() => ok('booking: saved to Supabase via RPC', true)).catch(async () => ok('booking: saved', false, await page.textContent('form').catch(() => '')));
  await page.goto(BASE + '#/my-data', { waitUntil: 'networkidle' });
  const delBtn = page.getByRole('button', { name: 'احذفي الطلب' });
  if (await delBtn.count()) { await delBtn.first().click(); await page.waitForSelector('text=تم حذف طلب الحجز'); ok('my-data: user deleted own booking with token', true); }
  else ok('my-data: booking listed', false);

  // FAQ + admin gate
  await page.goto(BASE + '#/faq', { waitUntil: 'networkidle' });
  await page.waitForSelector('details');
  ok('faq: 9 questions from DB', (await page.locator('details').count()) === 9);
  await page.goto(BASE + '#/admin', { waitUntil: 'networkidle' });
  await page.waitForSelector('text=دخول لوحة التحكم');
  ok('admin: login required', true);
  await page.getByLabel('البريد الإلكتروني').fill('nobody@example.com');
  await page.getByLabel('كلمة المرور').fill('wrong-password-123');
  await page.getByRole('button', { name: 'دخول' }).click();
  await page.waitForSelector('text=غير صحيحة', { timeout: 10000 }).then(() => ok('admin: wrong credentials rejected', true)).catch(() => ok('admin: wrong creds', false));
  await page.screenshot({ path: `${OUT}/06-admin-login.png` });

  // Desktop screenshot
  const d = await browser.newPage({ viewport: { width: 1366, height: 860 }, ignoreHTTPSErrors: true });
  await d.goto(BASE, { waitUntil: 'networkidle' });
  await d.waitForTimeout(500);
  await d.screenshot({ path: `${OUT}/07-desktop-home.png` });

  const real = errors.filter((e) => !/400|401|Invalid login/i.test(e));
  ok('no console errors', real.length === 0, real.slice(0, 3).join(' | '));
  console.log(results.join('\n'));
  await browser.close();
})().catch((e) => { console.log(results.join('\n')); console.error('CRASH', e.message); process.exit(1); });
