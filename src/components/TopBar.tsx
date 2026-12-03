import { IconClinicLogo, IconLogout, IconPlus, IconSearch, IconX } from '../icons'

interface Props {
  search: string
  onSearch: (v: string) => void
  onAdd: () => void
  onLogout?: () => void
}

export function TopBar({ search, onSearch, onAdd, onLogout }: Props) {
  return (
    <header class="sticky top-0 z-30 border-b border-slate-100/80 bg-bg/95 backdrop-blur-sm pt-[env(safe-area-inset-top)]">
      <div class="mx-auto max-w-6xl px-3 py-2 sm:px-4 sm:py-3">
        <div class="mb-2 flex items-center justify-between gap-2 sm:mb-3 sm:gap-3">
          <div class="flex min-w-0 items-center gap-2 sm:gap-3">
            <div
              class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white sm:h-11 sm:w-11 sm:rounded-2xl"
              aria-hidden="true"
            >
              <IconClinicLogo size={18} />
            </div>
            <div class="min-w-0">
              <p class="m-0 truncate text-[10px] font-bold text-primary sm:text-xs">
                عيادة أطفال وحديثي الولادة
              </p>
              <h1 class="m-0 truncate text-sm font-bold leading-snug text-ink sm:text-lg">
                د. محمد أنور
              </h1>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
                class="btn btn-ghost !min-h-10 !w-10 !rounded-full !p-0 text-muted ring-1 ring-slate-200 sm:!min-h-11 sm:!w-auto sm:!px-3"
                onClick={onLogout}
                aria-label="تسجيل الخروج"
              >
                <IconLogout size={16} />
                <span class="hidden sm:inline">خروج</span>
              </button>
            )}
          </div>
        </div>

        <div class="search-bar relative">
          <label class="sr-only" for="patient-search">
            بحث عن مريض
          </label>
          <span class="pointer-events-none absolute top-1/2 right-3 z-10 -translate-y-1/2 text-primary sm:right-3.5">
            <IconSearch size={18} />
          </span>
          <input
            id="patient-search"
            class="search-input"
            type="search"
            placeholder="ابحث بالاسم أو التليفون"
            value={search}
            onInput={(e) => onSearch((e.target as HTMLInputElement).value)}
            autocomplete="off"
            enterkeyhint="search"
          />
          {search && (
            <button
              type="button"
              class="btn btn-ghost absolute top-1/2 left-1.5 z-10 !min-h-9 !w-9 -translate-y-1/2 !rounded-full !p-0 text-muted sm:left-2 sm:!min-h-10 sm:!w-10"
              onClick={() => onSearch('')}
              aria-label="مسح البحث"
            >
              <IconX size={14} />
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
