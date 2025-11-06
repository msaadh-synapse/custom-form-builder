import type { ChangeEvent } from 'react'
import type { ReactNode } from 'react'
import type { AnyFormElement, FormElement, SelectOption } from '../hooks/useFormBuilder'

interface PropertiesPanelProps {
  element: AnyFormElement | null
  onUpdate: (id: string, producer: (config: any) => any) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
}

const alignmentOptions: Array<{ label: string; value: 'left' | 'center' | 'right' }> = [
  { label: 'Left', value: 'left' },
  { label: 'Center', value: 'center' },
  { label: 'Right', value: 'right' },
]

const headingLevels: Array<{ label: string; value: 'h1' | 'h2' | 'h3' }> = [
  { label: 'Heading 1', value: 'h1' },
  { label: 'Heading 2', value: 'h2' },
  { label: 'Heading 3', value: 'h3' },
]

const inputClass =
  'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30'

const labelClass = 'text-xs font-semibold uppercase tracking-wide text-slate-500'

const generateOptionId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `option-${Math.random().toString(36).slice(2, 10)}`

const renderHeadingControls = (
  element: FormElement<'heading'>,
  onUpdate: PropertiesPanelProps['onUpdate'],
) => (
  <div className="space-y-4">
    <div className="space-y-1">
      <label className={labelClass}>Level</label>
      <select
        className={inputClass}
        value={element.config.level}
        onChange={(event) =>
          onUpdate(element.id, (config) => ({
            ...config,
            level: event.target.value as 'h1' | 'h2' | 'h3',
          }))
        }
      >
        {headingLevels.map((item) => (
          <option key={item.value} value={item.value}>
            {item.label}
          </option>
        ))}
      </select>
    </div>

    <div className="space-y-1">
      <label className={labelClass}>Alignment</label>
      <div className="grid grid-cols-3 gap-2">
        {alignmentOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`rounded-lg border px-2 py-1 text-sm font-medium transition ${
              element.config.align === option.value
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-slate-200 text-slate-600 hover:border-accent/60'
            }`}
            onClick={() =>
              onUpdate(element.id, (config) => ({
                ...config,
                align: option.value,
              }))
            }
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>

    <div className="space-y-1">
      <label className={labelClass}>Content</label>
      <textarea
        className={`${inputClass} min-h-[120px]`}
        value={element.config.text}
        onChange={(event) =>
          onUpdate(element.id, (config) => ({
            ...config,
            text: event.target.value,
          }))
        }
      />
    </div>
  </div>
)

const renderParagraphControls = (
  element: FormElement<'paragraph'>,
  onUpdate: PropertiesPanelProps['onUpdate'],
) => (
  <div className="space-y-4">
    <div className="space-y-1">
      <label className={labelClass}>Alignment</label>
      <div className="grid grid-cols-3 gap-2">
        {alignmentOptions.map((option) => (
          <button
            key={option.value}
            type="button"
            className={`rounded-lg border px-2 py-1 text-sm font-medium transition ${
              element.config.align === option.value
                ? 'border-accent bg-accent/10 text-accent'
                : 'border-slate-200 text-slate-600 hover:border-accent/60'
            }`}
            onClick={() =>
              onUpdate(element.id, (config) => ({
                ...config,
                align: option.value,
              }))
            }
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>

    <div className="space-y-1">
      <label className={labelClass}>Content</label>
      <textarea
        className={`${inputClass} min-h-[120px]`}
        value={element.config.text}
        onChange={(event) =>
          onUpdate(element.id, (config) => ({
            ...config,
            text: event.target.value,
          }))
        }
      />
    </div>
  </div>
)

const renderTableControls = (
  element: FormElement<'table'>,
  onUpdate: PropertiesPanelProps['onUpdate'],
) => (
  <div className="space-y-4">
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-1">
        <label className={labelClass}>Rows</label>
        <input
          type="number"
          className={inputClass}
          min={1}
          value={element.config.rows}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              rows: Math.max(1, Number(event.target.value) || 1),
            }))
          }
        />
      </div>
      <div className="space-y-1">
        <label className={labelClass}>Columns</label>
        <input
          type="number"
          className={inputClass}
          min={1}
          value={element.config.columns}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              columns: Math.max(1, Number(event.target.value) || 1),
            }))
          }
        />
      </div>
    </div>

    <label className="flex items-center gap-3 text-sm text-slate-600">
      <input
        type="checkbox"
        checked={element.config.showHeader}
        onChange={(event) =>
          onUpdate(element.id, (config) => ({
            ...config,
            showHeader: event.target.checked,
          }))
        }
      />
      Show header row
    </label>
  </div>
)

const renderFieldControls = (
  element: FormElement<'text' | 'number' | 'select' | 'checkbox'>,
  onUpdate: PropertiesPanelProps['onUpdate'],
) => (
  <div className="space-y-4">
    <div className="space-y-1">
      <label className={labelClass}>Label</label>
      <input
        className={inputClass}
        value={element.config.label}
        onChange={(event) =>
          onUpdate(element.id, (config) => ({
            ...config,
            label: event.target.value,
          }))
        }
      />
    </div>

    {'placeholder' in element.config && (
      <div className="space-y-1">
        <label className={labelClass}>Placeholder</label>
        <input
          className={inputClass}
          value={element.config.placeholder}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              placeholder: event.target.value,
            }))
          }
        />
      </div>
    )}

    {'helperText' in element.config && (
      <div className="space-y-1">
        <label className={labelClass}>Helper Text</label>
        <textarea
          className={`${inputClass} min-h-[90px]`}
          value={element.config.helperText ?? ''}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              helperText: event.target.value,
            }))
          }
        />
      </div>
    )}

    {'minLength' in element.config && (
      <div className="flex gap-3">
        <input
          type="number"
          className={inputClass}
          placeholder="Min length"
          value={element.config.minLength ?? ''}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              minLength: event.target.value === '' ? undefined : Number(event.target.value),
            }))
          }
        />
        <input
          type="number"
          className={inputClass}
          placeholder="Max length"
          value={element.config.maxLength ?? ''}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              maxLength: event.target.value === '' ? undefined : Number(event.target.value),
            }))
          }
        />
      </div>
    )}

    {'min' in element.config && (
      <div className="flex gap-3">
        <input
          type="number"
          className={inputClass}
          placeholder="Min"
          value={element.config.min ?? ''}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              min: event.target.value === '' ? undefined : Number(event.target.value),
            }))
          }
        />
        <input
          type="number"
          className={inputClass}
          placeholder="Max"
          value={element.config.max ?? ''}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              max: event.target.value === '' ? undefined : Number(event.target.value),
            }))
          }
        />
        <input
          type="number"
          className={inputClass}
          placeholder="Step"
          value={element.config.step ?? ''}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              step: event.target.value === '' ? null : Number(event.target.value),
            }))
          }
        />
      </div>
    )}

    <label className="flex items-center gap-3 text-sm text-slate-600">
      <input
        type="checkbox"
        checked={element.config.required}
        onChange={(event) =>
          onUpdate(element.id, (config) => ({
            ...config,
            required: event.target.checked,
          }))
        }
      />
      Required
    </label>
  </div>
)

const handleOptionsChange = (
  event: ChangeEvent<HTMLInputElement>,
  index: number,
  options: SelectOption[],
) => {
  const next = options.map((option) => ({ ...option }))
  next[index] = {
    ...next[index],
    label: event.target.value,
    value: event.target.value.toLowerCase().replace(/\s+/g, '-'),
  }
  return next
}

const renderSelectOptions = (
  element: FormElement<'select'>,
  onUpdate: PropertiesPanelProps['onUpdate'],
) => (
  <div className="space-y-3">
    <p className={labelClass}>Options</p>
    {element.config.options.map((option, idx) => (
      <div key={option.id} className="flex items-center gap-2">
        <input
          className={`${inputClass} flex-1`}
          value={option.label}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              options: handleOptionsChange(event, idx, config.options),
            }))
          }
        />
        <button
          type="button"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500"
          onClick={() =>
            onUpdate(element.id, (config) => ({
              ...config,
              options: config.options.filter((item: SelectOption) => item.id !== option.id),
            }))
          }
        >
          ✕
        </button>
      </div>
    ))}
    <button
      type="button"
      className="w-full rounded-full border border-dashed border-slate-300 bg-white py-2 text-sm font-medium text-slate-600"
      onClick={() =>
        onUpdate(element.id, (config) => ({
          ...config,
          options: [
            ...config.options,
            {
              id: generateOptionId(),
              label: `Option ${config.options.length + 1}`,
              value: `option-${config.options.length + 1}`,
            },
          ],
        }))
      }
    >
      Add option
    </button>
  </div>
)

export const PropertiesPanel = ({ element, onUpdate, onDelete, onDuplicate }: PropertiesPanelProps) => {
  return (
    <aside className="flex h-full w-full flex-shrink-0 flex-col gap-3 overflow-y-auto rounded-xl bg-panel p-4 shadow-soft sm:w-80 sm:gap-4 sm:rounded-2xl sm:p-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Properties</p>
        <h2 className="text-base font-bold text-slate-800 sm:text-xl">Fine tune selection</h2>
      </header>

      {!element && (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white/70 p-6 text-sm text-slate-500">
          Select a block on the canvas to edit its configuration.
        </div>
      )}

      {element && (() => {
        let content: ReactNode = null
        if (element.type === 'heading') {
          content = renderHeadingControls(element, onUpdate)
        } else if (element.type === 'paragraph') {
          content = renderParagraphControls(element, onUpdate)
        } else if (element.type === 'table') {
          content = renderTableControls(element, onUpdate)
        } else if (element.type === 'select') {
          content = (
            <div className="space-y-4">
              {renderFieldControls(element, onUpdate)}
              {renderSelectOptions(element, onUpdate)}
            </div>
          )
        } else {
          content = renderFieldControls(
            element as FormElement<'text' | 'number' | 'checkbox'>,
            onUpdate,
          )
        }

        return (
          <div className="flex flex-1 flex-col gap-6 pr-2">
            <div className="flex items-center justify-between text-sm">
              <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white">
                {element.type}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold uppercase tracking-wide text-slate-600"
                  onClick={() => onDuplicate(element.id)}
                >
                  Duplicate
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-rose-600"
                  onClick={() => onDelete(element.id)}
                >
                  Delete
                </button>
              </div>
            </div>

            {content}
          </div>
        )
      })()}
    </aside>
  )
}

export default PropertiesPanel
