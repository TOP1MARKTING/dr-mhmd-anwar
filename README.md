# عيادة د. محمد أنور — سجلات المرضى

تطبيق ويب (Preact + Vite) مربوط بـ **Firebase**: Auth + Firestore + Storage.

## التشغيل

```bash
npm install
npm run dev
```

## إعداد Firebase (مهم)

### 1) Authentication
1. من Firebase Console → **Authentication** → فعّل **Email/Password**
2. أضف مستخدم جديد، مثال:
   - Email: `doctor@dr-mhmd-anwer.firebaseapp.com`
   - Password: اختر كلمة مرور قوية
3. في شاشة الدخول يمكن كتابة `doctor` فقط (يتحوّل تلقائياً لنفس البريد) أو البريد كاملاً

### 2) Firestore
1. أنشئ قاعدة **Firestore**
2. انشر القواعد من الملف `firestore.rules` (أو الصقها يدوياً):

```
allow read, write: if request.auth != null;
```

على مجموعة `patients`

### 3) Storage
1. فعّل **Storage**
2. انشر القواعد من `storage.rules` (مسار `patients/...` للمستخدمين المسجّلين فقط)

### 4) نشر القواعد (اختياري عبر CLI)

```bash
npm i -g firebase-tools
firebase login
firebase use dr-mhmd-anwer
firebase deploy --only firestore:rules,storage
```

## ماذا يُحفظ أين؟

| البيانات | المكان |
|---------|--------|
| تسجيل الدخول | Firebase Auth |
| المرضى + ميتاداتا الملفات | Firestore (`patients`) |
| ملفات الروشتات/التحاليل/الأشعة | Storage (`patients/{id}/...`) |

## البناء

```bash
npm run build
npm run preview
```
