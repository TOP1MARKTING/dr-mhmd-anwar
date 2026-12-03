# عيادة د. محمد أنور — سجلات المرضى

تطبيق ويب (Preact + Vite) مربوط بـ **Firebase المجاني فقط**: Auth + Firestore (خطة Spark — من غير بطاقة بنكية ومن غير أي خدمة مدفوعة).
**مفيش Firebase Storage** في المشروع: الصور والـ PDF بتتخزن في Firestore.

## التشغيل

```bash
npm install
npm run dev
```

## إعداد Firebase

### 1) Authentication
1. من Firebase Console → **Authentication** → فعّل **Email/Password**
2. أضف مستخدم جديد، مثال:
   - Email: `doctor@dr-mhmd-anwer.firebaseapp.com`
   - Password: اختر كلمة مرور قوية
3. في شاشة الدخول يمكن كتابة `doctor` فقط (يتحوّل تلقائياً لنفس البريد) أو البريد كاملاً

### 2) Firestore
1. أنشئ قاعدة **Firestore**
2. انشر القواعد من الملف `firestore.rules`

### نشر القواعد عبر CLI

```bash
npm i -g firebase-tools
firebase login
firebase use dr-mhmd-anwer
firebase deploy --only firestore:rules
```

## ماذا يُحفظ أين؟

| البيانات | المكان |
|---------|--------|
| تسجيل الدخول | Firebase Auth |
| بيانات المريض + سجل الزيارات + بيانات الملفات + الصورة المصغّرة | Firestore: مستند `patients/{id}` |
| الصورة/الـ PDF الكامل لكل ملف | Firestore: مستند منفصل `patients/{id}/blobs/{fileId}` (بيتحمّل عند الفتح بس) |

الصور بتتضغط في المتصفح (حد أقصى 800px، حوالي 30–80KB للصورة) قبل الحفظ، فالقائمة والصفحات بتفضل سريعة.

## الحدود (على الخطة المجانية)

- **150 ملف لكل مريض** (روشتات + تحاليل + أشعة).
- **PDF حتى 650KB** (أكبر من كده: صوّر الصفحة كصورة).
- **Firestore المجاني:** 1GB بيانات + 20k كتابة/يوم + 50k قراءة/يوم — يكفي آلاف الصور المضغوطة لعيادة واحدة.

## النشر (اختياري)

```bash
npm run build
npm run preview
```

للنشر على Firebase Hosting (مجاني): `firebase deploy --only hosting` (ملف `firebase.json` جاهز بعمل `dist` وrewrites للـ SPA).

## الأمان

القواعد الحالية تسمح لأي مستخدم مسجّل بقراءة/تعديل سجلات المرضى. هذا مقبول استخداماً لمعدّة واحدة بسيطة، لكن لا تنشر رابط التطبيق علنًا إلا بعد تضييق القواعد على بريد الدكتور فقط في `firestore.rules`.
