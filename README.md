# طريق الظلام — Kagetsuro

لعبة أكشن سولز ثلاثية الأبعاد (React + Vite + TypeScript + Three.js) تدور في مملكة **Kagetsuro** عبر 10 أقاليم مترابطة، و20 Mini-Boss، و10 Main Bosses، و3 نهايات متعددة (بينها نهاية سرية حقيقية).

---

## 1. التشغيل والتجربة في المتصفح (محليًا)

تأكد من تثبيت **Node.js 20+** (يفضل **22**)، ثم نفّذ:

```bash
npm install --legacy-peer-deps
npm run dev
```

افتح المتصفح على `http://localhost:3000`.

لاختبار نسخة الإنتاج (Build):

```bash
npm run build
npm run preview
```

---

## 2. تشغيل الاختبارات الآلية الشاملة

يتضمن المشروع اختبارات آلية تغطي جميع الأنظمة الأساسية باستخدام `node:test` و`tsx`:

```bash
npm test
```

ملفات الاختبارات داخل مجلد `tests/`:
- `world.test.ts`: المناطق العشر، التضاريس، المياه، المخاطر، تماثيل النحات، نقاط الخطاف، الاختصارات، المواقع السرية.
- `story.test.ts`: القصة، المشاهد، الفصائل، المهام العشر، الشخصيات الـ12، شروط النهايات الثلاث والنهاية السرية.
- `combat.test.ts`: الحركات القتالية، الصد والضربات المضادة، مراحل الشوغون كاغي، تسجيل الأعداء والزعماء.
- `combatArtsAndNinjutsu.test.ts`: تقنيات Combat Arts (Ashina Cross, One Mind, Dragon Flash...) وتقنيات النينجوتسو الثلاث وحسابات سحابة الدخان.
- `prosthetics.test.ts`: أدوات الذراع الاصطناعية الـ11 ونماذج الترقية وتكاليف الأرواح.
- `enemiesAndBosses.test.ts`: الـ20 Mini-Boss والـ10 Main Bosses والأختام الإقليمية.
- `statusEffects.test.ts`: الاحتراق والتسمم والرعب والصعق والعلاج والمقاومات.
- `economyAndEmblems.test.ts`: المتاجر والغنائم وشجرة المهارات ورموز الأرواح.
- `savesAndTraining.test.ts`: خانات الحفظ الثلاث، التوافق مع الحفظ القديم (v9)، الإعدادات، والدوجو والتحديات.

ولتشغيل جميع الفحوصات معًا (TypeScript + الاختبارات + البناء):

```bash
npm run check:all
```

---

## 3. الرفع إلى GitHub

### الطريقة الأولى (الأسهل داخل AI Studio)
استخدم زر **GitHub** في الشريط أو الزر المباشر الذي يظهر في المحادثة لربط المشروع ورفعه مباشرةً.

### الطريقة الثانية (يدويًا عبر Terminal)
```bash
git init
git add .
git commit -m "Kagetsuro game with full tests and Android CI"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO_NAME.git
git push -u origin main
```

---

## 4. إنشاء ملف APK وتثبيته على Android

### الطريقة الأولى: تلقائيًا عبر GitHub Actions (بدون تثبيت Android Studio)
1. ارفع المشروع إلى GitHub على الفرع `main` (أو شغّل Workflow يدويًا من تبويب **Actions**).
2. افتح تبويب **Actions** -> **CI & Android APK**.
3. بعد اكتمال المهمتين (`verify` ثم `android-apk`)، انزل إلى قسم **Artifacts** وحمّل **`kagetsuro-debug-apk`**.
4. فك الضغط وانقل `app-debug.apk` إلى هاتفك وقم بتثبيته (قد يطلب تفعيل «التثبيت من مصادر غير معروفة»).

### الطريقة الثانية: محليًا عبر Capacitor وAndroid Studio
تحتاج إلى **Java 21** و**Android Studio**:

```bash
npm install --legacy-peer-deps
npm run build
npm install --no-save --legacy-peer-deps @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync android
```

ثم لبناء ملف Debug APK من سطر الأوامر:

```bash
cd android
./gradlew assembleDebug
```

ستجد ملف الـAPK جاهزًا هنا:
`android/app/build/outputs/apk/debug/app-debug.apk`

أو افتح المشروع في Android Studio عبر `npx cap open android` ثم **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

---

> **ملاحظة حول الحجم والأداء على Android:** اللعبة تستخدم WebGL (`Three.js`). إذا لاحظت بطئًا على هاتف متوسط الأداء، اختر جودة الرسوم **متوسطة** أو **منخفضة** من قائمة **الإعدادات** داخل اللعبة.
