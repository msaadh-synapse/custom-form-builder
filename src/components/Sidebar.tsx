import type { CSSProperties } from 'react'
import { useDraggable } from '@dnd-kit/core'
import type { BuilderElementType } from '../hooks/useFormBuilder'

interface SidebarProps {
  onAdd: (type: BuilderElementType) => void
  disabled?: boolean
}

interface PaletteItem {
  type: BuilderElementType
  label: string
  description: string
}

const PALETTE_ITEMS: PaletteItem[] = [
  {
    type: 'heading',
    label: 'Heading',
    description: 'Drag to add H1–H3 headings',
  },
  {
    type: 'paragraph',
    label: 'Paragraph',
    description: 'Supports multi-line rich copy',
  },
  {
    type: 'table',
    label: 'Table',
    description: 'Editable rows & columns',
  },
  {
    type: 'text',
    label: 'Text Input',
    description: 'Single line text field',
  },
  {
    type: 'number',
    label: 'Number Input',
    description: 'Numeric input with validation',
  },
  {
    type: 'select',
    label: 'Select Dropdown',
    description: 'Customisable options list',
  },
  {
    type: 'checkbox',
    label: 'Checkbox',
    description: 'Boolean field with helper text',
  },
]

const PaletteCard = ({ item, onActivate, disabled }: { item: PaletteItem; onActivate: () => void; disabled?: boolean }) => {
  const { attributes, listeners, setNodeRef, isDragging, transform } = useDraggable({
    id: `palette-${item.type}`,
    data: {
      origin: 'palette',
      type: item.type,
    },
    disabled,
  })

  const style: CSSProperties = transform
    ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`
      }
    : {}

  return (
    <button
      ref={setNodeRef}
      type="button"
      onClick={onActivate}
      className={`group w-full max-w-full rounded-lg border border-slate-700 bg-slate-900/80 p-3 text-left transition hover:border-accent hover:bg-slate-800/80 sm:rounded-xl sm:p-4 ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-grab active:cursor-grabbing'} ${isDragging ? 'opacity-30' : ''}`}
      style={style}
      {...listeners}
      {...attributes}
    >
      <span className="block text-sm font-semibold text-white sm:text-base">{item.label}</span>
      <span className="mt-1 block text-xs text-slate-300 sm:text-sm">{item.description}</span>
      <span className="mt-2 inline-flex items-center text-xs font-medium uppercase tracking-wide text-accent sm:mt-4">
        Drag or click to add
      </span>
    </button>
  )
}

/**
 * Sidebar listing the available components for the builder palette.
 */
export const Sidebar = ({ onAdd, disabled }: SidebarProps) => {
  return (
    <aside className="flex w-full max-w-full flex-shrink-0 flex-col gap-3 overflow-x-hidden rounded-xl bg-sidebar/95 p-3 shadow-soft sm:w-72 sm:gap-4 sm:rounded-2xl sm:p-4">
      <header className="space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Components</p>
        <h2 className="text-base font-bold text-white sm:text-xl">Drag blocks into the canvas</h2>
      </header>

      <div className="mt-2 grid gap-2 sm:gap-3">
        {PALETTE_ITEMS.map((item) => (
          <PaletteCard
            key={item.type}
            item={item}
            disabled={disabled}
            onActivate={() => onAdd(item.type)}
          />
        ))}
      </div>
    </aside>
  )
}

export default Sidebar
