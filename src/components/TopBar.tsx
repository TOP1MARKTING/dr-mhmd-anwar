import { IconClinicLogo, IconLogout, IconPlus, IconSearch, IconX } from '../icons'

interface Props {
  search: string
  onSearch: (v: string) => void
  onAdd: () => void
  onLogout?: () => void
}

export function TopBar({ search, onSearch, onAdd, onLogout }: Props) {
  return (
    <header class="sticky top-0 z-30 border-b border-slate-100/80 bg-bg/95 backdrop-blur-sm">
      <div class="mx-auto max-w-6xl px-4 py-3">
        <div class="mb-3 flex items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-3">
            <div
              class="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-white"
              aria-hidden="true"
            >
              <IconClinicLogo size={22} />
            </div>
            <div class="min-w-0">
              <p class="m-0 text-xs font-bold text-primary">عيادة أطفال وحديثي الولادة</p>
              <h1 class="m-0 truncate text-base font-bold leading-snug text-ink sm:text-lg">
                د. محمد أنور
              </h1>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <button
              type="button"
              class="btn btn-primary !hidden !min-h-11 sm:!inline-flex"
              onClick={onAdd}
            >
              <IconPlus size={18} />
              إضافة مريض
            </button>
            {onLogout && (
              <button
                type="button"
                class="btn btn-ghost !min-h-11 !rounded-full !px-3 text-muted ring-1 ring-slate-200"
                onClick={onLogout}
                aria-label="تسجيل الخروج"
              >
                <IconLogout size={18} />
                <span class="hidden sm:inline">خروج</span>
              </button>
            )}
          </div>
        </div>

        <div class="search-bar relative">
          <label class="sr-only" for="patient-search">
            بحث عن مريض
          </label>
          <span class="pointer-events-none absolute top-1/2 right-3.5 z-10 -translate-y-1/2 text-primary">
            <IconSearch size={20} />
          </span>
          <input
            id="patient-search"
            class="search-input"
            type="search"
            placeholder="ابحث بالاسم أو رقم التليفون أو التشخيص"
            value={search}
            onInput={(e) => onSearch((e.target as HTMLInputElement).value)}
            autocomplete="off"
            enterkeyhint="search"
          />
          {search && (
            <button
              type="button"
              class="btn btn-ghost absolute top-1/2 left-2 z-10 !min-h-9 !w-9 -translate-y-1/2 !rounded-full !p-0 text-muted"
              onClick={() => onSearch('')}
              aria-label="مسح البحث"
            >
              <IconX size={16} />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
