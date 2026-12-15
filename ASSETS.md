# أصول Forma Studio

- نماذج الأجهزة والعلامة الهندسية والخامات الإجرائية ورسومات البديل من إنشاء هذا المشروع في model.ts وviewer.ts وstyle.css. لا ملفات CAD أو صور خارجية.
- Cairo Variable من Cairo Project Authors عبر @fontsource-variable/cairo. [المصدر](https://github.com/Gue3bara/Cairo). ترخيص SIL OFL 1.1.
- Space Grotesk Variable من Space Grotesk Project Authors عبر @fontsource-variable/space-grotesk. [المصدر](https://github.com/floriankarsten/space-grotesk). ترخيص SIL OFL 1.1.
- [Lucide](https://lucide.dev) لمساهمي Lucide ومكونات Feather من Cole Bemis. ISC وMIT.
- [Three.js](https://threejs.org) لمؤلفي Three.js. MIT.

الخطوط تُخدم محليًا، ونصوص الرخص مرفقة في public/licenses.

## إضافات الجولة الثانية

رسومات الملحقات المتجهة في accessories.ts، وتفاصيل الخياطة والنسيج والحروف والهيكل المثقّب في model.ts، والرسوم الثنائية عند غياب WebGL في viewer.ts أعمال أصلية مولدة بالكود داخل المشروع. تُرسم رموز المفاتيح باستخدام خط النظام sans-serif دون تضمين ملفات خط أخرى أو طلب صور خارجية.

## إضافات الجولة الثالثة

أُنشئت مجسمات Glide وGrid Mini وPort 4 محليًا في model.ts باستعمال Three.js، ورسوم الملحقات في accessories.ts. رسوم المسقط العلوي في top.ts أصلية مبنية بأشكال SVG وأنماط شبكية وتدرجات محلية، وتستعمل Arial أو sans-serif من النظام لتسميات المفاتيح. أدوات المخطط من حزمة Lucide المرخصة الموضحة أعلاه. لا ملفات خارجية جديدة.

## الجولة الرابعة

مسارات الكابلات ونقاط الانحناء ومنطقة حركة الفأرة رسوم SVG وCSS محلية في cable-ui.ts وcables.css. الأيقونات من حزمة Lucide الموثّقة أعلاه. لا أصول أو خدمات جديدة من الشبكة.

## الجولة الخامسة

مكونات Frame 24 وFrame 32 وحامل Lift، ولوحات العرض التجريدية، وتفاصيل المنافذ والتهوية ورسومات المسقط العلوي مرسومة داخل المشروع بمتجهات SVG ودوال محلية في frame-art.ts وtop.ts وaccessories.ts. لا صور منتجات خارجية أو شعارات مصنّعين. أيقونات التحكم من Lucide الموثق أعلاه.

## هوية Forma Studio

الملفات public/brand/mark.svg وpublic/brand/inverse.svg وpublic/brand/favicon.svg مورّدة للمشروع. استُخدمت دون تعديل في رأس التطبيق وعلى الأجهزة وفي أيقونة المتصفح. يقرأ المجسم ملفات SVG محليًا كخامة. لا تُرسل طلبات إلى خدمة تصميم أو مكتبة شعارات خارجية.


## Pulse Duo

الرسمان الأمامي والخلفي في pulse-art.ts من إنشاء المشروع باستخدام SVG برمجي محلي وخامات متجهة، مع ملفات شعار Forma Studio المورّدة. رسم المسقط في top.ts والمصغّر في frames.css. لا صور أو نماذج مستوردة من متاجر خارجية.

