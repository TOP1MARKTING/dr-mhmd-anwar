import { useEffect, useRef, useState } from 'preact/hooks'
import { login } from '../store/auth'
import { warmFirestore } from '../lib/firebase'
import { IconClinicLogo, IconEye, IconEyeOff, IconHeart, IconUser } from '../icons'

interface Props {
  onSuccess: () => void
}

export function LoginPage({ onSuccess }: Props) {
  const passRef = useRef<HTMLInputElement>(null)
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPass, setShowPass] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (passRef.current) passRef.current.type = showPass ? 'text' : 'password'
  }, [showPass])

  const submit = async (e: Event) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    // ابدأ تحميل Firestore بالتوازي مع طلب تسجيل الدخول
    warmFirestore()
    try {
      const result = await login(username, password)
      if (!result.ok) {
        setError(result.error)
        return
      }
      onSuccess()
    } finally {
      setBusy(false)
    }
  }

  return (
    <div class="login-page relative flex min-h-dvh items-center justify-center overflow-x-hidden overflow-y-auto px-3 py-3 sm:px-4 sm:py-10">
      {/* زينة خلفية أطفال خفيفة */}
      <div class="login-decor" aria-hidden="true">
        <span class="decor decor-balloon decor-a" />
        <span class="decor decor-balloon decor-b" />
        <span class="decor decor-balloon decor-c" />
        <span class="decor decor-star decor-d" />
        <span class="decor decor-star decor-e" />
        <span class="decor decor-star decor-f" />
        <span class="decor decor-heart decor-g" />
        <span class="decor decor-dot decor-h" />
        <span class="decor decor-dot decor-i" />
        <span class="decor decor-teddy decor-j" />
      </div>

      <div class="login-shell fade-in relative z-10 my-auto" dir="ltr">
        {/* صورة الدكتور — يسار */}
        <aside class="doctor-panel" aria-label="صورة الدكتور">
          <img
            src="/images/doctor.jpg"
            alt="د. محمد أنور محمد حسن — طبيب الأطفال وحديثي الولادة"
            width={480}
            height={640}
            decoding="async"
            fetchpriority="high"
          />
          <div class="doctor-panel-fade" />
          <div class="doctor-panel-meta" dir="rtl">
            <p class="m-0 text-base font-bold">د. محمد أنور محمد حسن</p>
            <p class="m-0 mt-1 flex items-center gap-1.5 text-sm opacity-95">
              <IconHeart size={14} />
              طبيب الأطفال وحديثي الولادة
            </p>
          </div>
        </aside>

        {/* فورم الدخول — يمين */}
        <section class="login-card" dir="rtl">
          <div class="mb-2 text-center sm:mb-5">
            <div
              class="mx-auto mb-1.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary sm:mb-3 sm:h-14 sm:w-14 sm:rounded-2xl"
              aria-hidden="true"
            >
              <IconClinicLogo size={18} />
            </div>
            <h1 class="m-0 text-base font-bold text-ink sm:text-2xl">عيادة د. محمد أنور</h1>
            <p class="mt-0.5 mb-0 text-[11px] text-muted sm:mt-1 sm:text-sm">
              أطفال وحديثي الولادة — تسجيل الدخول
            </p>
          </div>

          <form class="flex flex-col gap-2.5 sm:gap-4" onSubmit={submit} noValidate aria-labelledby="login-title">
            <h2 id="login-title" class="sr-only">
              نموذج تسجيل الدخول
            </h2>

            <div>
              <label class="mb-1.5 block text-sm font-bold text-ink" for="login-user">
                البريد أو اسم المستخدم
              </label>
              <div class="relative">
                <span class="pointer-events-none absolute top-1/2 right-3.5 z-10 -translate-y-1/2 text-primary/70">
                  <IconUser size={18} />
                </span>
                <input
                  id="login-user"
                  class={`login-field login-field-icon ${error ? 'input-error' : ''}`}
                  type="text"
                  autocomplete="username"
                  value={username}
                  onInput={(e) => {
                    setUsername((e.target as HTMLInputElement).value)
                    if (error) setError('')
                  }}
                  placeholder="doctor أو doctor@..."
                />
              </div>
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-bold text-ink" for="login-pass">
                كلمة المرور
              </label>
              <div class="relative">
                <input
                  ref={passRef}
                  id="login-pass"
                  class={`login-field pl-12 ${error ? 'input-error' : ''}`}
                  type="password"
                  autocomplete="current-password"
                  value={password}
                  onInput={(e) => {
                    setPassword((e.target as HTMLInputElement).value)
                    if (error) setError('')
                  }}
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  class="btn btn-ghost absolute top-1/2 left-1 !min-h-10 !w-10 -translate-y-1/2 !rounded-full !p-0 text-muted"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                >
                  {showPass ? <IconEyeOff size={18} /> : <IconEye size={18} />}
                </button>
              </div>
            </div>

            {error && (
              <p class="m-0 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              class="btn btn-primary w-full !min-h-11 text-sm sm:!min-h-12 sm:text-base"
              disabled={busy}
            >
              {busy ? 'جاري الدخول...' : 'تسجيل الدخول'}
            </button>
          </form>
        </section>
      </div>
    </div>
  )
}
