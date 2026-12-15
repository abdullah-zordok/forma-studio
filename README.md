# Forma Studio

Forma Studio | 3D consumer electronics showcase and comparison

تجربة أجهزة تصورية تعمل محليًا. الأسعار بالريال السعودي، والمخزون والوظائف افتراضية. السلة تحفظ باقة واحدة قابلة لتغيير الكمية، ويطلب التطبيق تأكيدًا لاستبدالها. يعيد زر «إعادة الضبط» في التذييل الاختيارات والسلة إلى البداية. تظل اللغة محفوظة.

## Quick start

Node.js 24 and npm

```sh
npm ci
npm test
npm run build
npm run dev
```

Open the local URL printed by the development server. The production build is in `dist/`.

This portfolio demo runs in the browser. Use sample data only.

[Asset credits and licensing](ASSETS.md)

## حفظ التجهيزات والطلبات التجريبية

يعمل العرض ثلاثي الأبعاد ومخطط المكتب محليًا. من المقارنة اختر «حفظ المقارنة» ثم «مقارناتي» للعودة إلى الطرازات وإعدادات الاستماع أو مساحة العمل. من السلة اختر «مراجعة طلب تجريبي» ثم أكّد لتسجيل الطلب محليًا وتفريغ السلة. لا توجد مدفوعات أو شحن. المخزون تجريبي لكل مساحة ضيف ويُخصم حسب الطراز والخيارات. يُحسب زوج السماعات مرة واحدة.

الحفظ على الخادم اختياري وصريح من شريط الحفظ. تشمل النسخة اللغة والتكوين والباقات والمكاتب وتقدّم التجهيز والمقارنات والسلة وسجل الطلبات. تُستبعد الأسماء المخصّصة وتُستعاد الباقات والمكاتب بأسماء مرقّمة. تحلّ الاستعادة محل بيانات التطبيق المحلية في `forma-1` و`forma-layout-1` و`forma-book-1` وتغلق معاينات النقل والترقية المؤقتة. مسح البيانات المحلية لا يحذف النسخة على الخادم. إذا حُذف سجل طلبات محفوظ محليًا، استعد النسخة أو احذفها صراحة قبل بدء سجل جديد.

يتحقق `server/domain.ts` من بنية الإصدار 1 والتوافق والمخزون وثبات الطلبات السابقة، ويعيد حساب الأسعار بالريال وتفاصيل المكاتب والمقارنات من الفهرس. الحد 512 KiB لكل من المدخل والحالة و2500 صف إجمالًا عبر الجداول التسعة. للتحقق باستخدام Node.js 24 شغّل `npm test` و`npm run build` و`node --experimental-strip-types --test qa/domain-cloud.test.mjs`.


## Guest workspace API

الحفظ السحابي اختياري لكل متصفح. استخدم بيانات تجريبية فقط. الحفظ والاستعادة والحذف تتم من زر السحابة. مسح ملفات تعريف الارتباط يفقدك الوصول للنسخة المحفوظة.

The local UI works offline after loading. A manual save sends a validated snapshot to a Node Vercel Function. No sign-in is required. The server uses Zod, Drizzle and PostgreSQL. A random HttpOnly cookie identifies this browser for 30 days of inactivity. Only its scoped hash is stored in the database. Restore explicitly before editing a copy from another tab. A version conflict preserves the local changes and rejects the write.

1. Use Node 24 and run `npm ci`. In a disposable local PostgreSQL database run `db/schema.sql` once as an administrator. Set the generated application role's password separately using psql's `\password`.
2. Set `DATABASE_URL` in the server process environment with that restricted role. Use a loopback host for local tests. Never expose the URL through a Vite variable.
3. Run `npm test`, `npm run build`, `npm run test:api` and `npm run preview:api`. The standard front-end dev server alone does not serve the API. Integration tests require a disposable local database.
4. Deploy with the normal build command and a sensitive `DATABASE_URL` pointing to Supabase's transaction pooler on port 6543. Schedule `db/expire.sql` hourly as the migration owner. The build generates the server bundle outside the static site.

The endpoint at `/api/workspace` requires the header `X-Workspace: 1`. GET reads the snapshot. PUT and DELETE require same-origin JSON and a matching version. Writes replace the snapshot and its domain rows in one transaction under row-level security. Limits include 512 KiB input, 2,500 projected rows and 40 writes per IP per minute. Only use sample data.

