import type { TabId } from '../types'

interface TabDef {
  id: TabId
  label: string
  count: number
}

interface Props {
  tabs: TabDef[]
  active: TabId
  onChange: (id: TabId) => void
}

export function Tabs({ tabs, active, onChange }: Props) {
  return (
    <div role="tablist" aria-label="ملفات المريض" class="flex gap-1 rounded-xl bg-white/80 p-0.5 ring-1 ring-slate-200/80">
      {tabs.map((tab) => {
        const selected = tab.id === active
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={selected}
            aria-controls={`panel-${tab.id}`}
            tabIndex={selected ? 0 : -1}
            class={`btn flex-1 !min-h-8 !gap-0.5 !rounded-lg !px-1 text-[11px] transition-colors duration-150 sm:!min-h-9 sm:!gap-1 sm:!px-1.5 sm:text-xs ${
              selected ? 'bg-primary text-white shadow-sm' : 'bg-transparent text-muted'
            }`}
            onClick={() => onChange(tab.id)}
          >
            {tab.label}
            <span
              class={`rounded-full px-1.5 text-[10px] font-bold ${
                selected ? 'bg-white/20 text-white' : 'bg-slate-100 text-muted'
              }`}
            >
              {tab.count}
            </span>
          </button>
        )
      })}
    </div>
  )
}
