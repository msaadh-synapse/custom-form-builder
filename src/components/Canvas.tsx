import { useDroppable } from '@dnd-kit/core'
import type { UniqueIdentifier } from '@dnd-kit/core'
import { CSS } from '@dnd-kit/utilities'
import { useMemo } from 'react'
import type { CSSProperties } from 'react'
import { useSortable, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable'
import type { AnyFormElement, FormElement } from '../hooks/useFormBuilder'

interface CanvasProps {
  elements: AnyFormElement[]
  selectedId: string | null
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  onUpdate: (id: string, producer: (config: any) => any) => void
}

interface CanvasBlockProps {
  element: AnyFormElement
  isSelected: boolean
  onSelect: (id: string) => void
  onDelete: (id: string) => void
  onDuplicate: (id: string) => void
  onUpdate: (id: string, producer: (config: any) => any) => void
}

const DragHandle = ({ listeners }: { listeners: Record<string, unknown> }) => (
  <button
    type="button"
    aria-label="Drag block"
    className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow-sm"
    {...listeners}
  >
    <span className="text-lg">⋮⋮</span>
  </button>
)

const BlockActions = ({ id, onDelete, onDuplicate }: { id: string; onDelete: (id: string) => void; onDuplicate: (id: string) => void }) => (
  <div className="absolute -left-7 top-2 flex flex-row gap-1 sm:-left-9 sm:top-1/2 sm:-translate-y-1/2 sm:flex-col sm:gap-2">
    <button
      type="button"
      className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 shadow overflow-hidden sm:h-8 sm:w-8"
      onClick={() => onDuplicate(id)}
      aria-label="Duplicate"
    >
      <span className="text-xs sm:text-sm leading-none">⧉</span>
    </button>
    <button
      type="button"
      className="flex h-7 w-7 items-center justify-center rounded-full border border-rose-200 bg-white text-rose-500 shadow overflow-hidden sm:h-8 sm:w-8"
      onClick={() => onDelete(id)}
      aria-label="Delete"
    >
      <span className="text-xs sm:text-sm leading-none">✕</span>
    </button>
  </div>
)

const alignmentClassMap: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

const generateOptionId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `option-${Math.random().toString(36).slice(2, 10)}`

const EditableHeading = ({
  element,
  onUpdate,
}: {
  element: FormElement<'heading'>
  onUpdate: CanvasBlockProps['onUpdate']
}) => {
  const HeadingTag = element.config.level
  
  // ECME theme inspired typography styles
  const headingStyles = {
    h1: 'text-4xl font-bold leading-tight tracking-tight text-slate-800',
    h2: 'text-3xl font-semibold leading-tight tracking-tight text-slate-800',
    h3: 'text-2xl font-semibold leading-snug tracking-tight text-slate-800',
  }
  
  return (
    <HeadingTag
      className={`w-full rounded border border-transparent bg-transparent focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 ${
        headingStyles[element.config.level]
      } ${alignmentClassMap[element.config.align]}`}
      contentEditable
      suppressContentEditableWarning
      onBlur={(event) => {
        const target = event.currentTarget
        if (target) {
          const textContent = target.textContent ?? ''
          onUpdate(element.id, (config) => ({
            ...config,
            text: textContent,
          }))
        }
      }}
    >
      {element.config.text}
    </HeadingTag>
  )
}

const EditableParagraph = ({
  element,
  onUpdate,
}: {
  element: FormElement<'paragraph'>
  onUpdate: CanvasBlockProps['onUpdate']
}) => (
  <p
    className={`min-h-[3rem] w-full rounded border border-transparent bg-transparent text-base leading-relaxed text-slate-700 ${alignmentClassMap[element.config.align]} focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20`}
    contentEditable
    suppressContentEditableWarning
    onBlur={(event) => {
      const target = event.currentTarget
      if (target) {
        const textContent = target.textContent ?? ''
        onUpdate(element.id, (config) => ({
          ...config,
          text: textContent,
        }))
      }
    }}
  >
    {element.config.text}
  </p>
)

const EditableTable = ({
  element,
  onUpdate,
}: {
  element: FormElement<'table'>
  onUpdate: CanvasBlockProps['onUpdate']
}) => (
  <div className="w-full overflow-auto rounded-lg border border-slate-200">
    <table className="w-full border-collapse bg-white text-left text-sm">
      <tbody>
        {element.config.data.map((row: string[], rowIdx: number) => (
          <tr key={`row-${rowIdx}`} className={rowIdx === 0 && element.config.showHeader ? 'bg-slate-100 font-semibold uppercase text-xs' : ''}>
            {row.map((cell, colIdx) => (
              <td key={`cell-${colIdx}`} className="border border-slate-200 p-2">
                <input
                  className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-sm focus:border-accent focus:outline-none focus:ring-1 focus:ring-accent/60"
                  value={cell}
                  onChange={(event) =>
                    onUpdate(element.id, (config) => {
                      const nextData = config.data.map((rowData: string[]) => rowData.slice())
                      nextData[rowIdx][colIdx] = event.target.value
                      return {
                        ...config,
                        data: nextData,
                      }
                    })
                  }
                />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const EditableField = ({
  element,
  onUpdate,
}: {
  element: FormElement<'text' | 'number' | 'select' | 'checkbox'>
  onUpdate: CanvasBlockProps['onUpdate']
}) => {
  const shared = (
    <div className="flex flex-col gap-2">
      <label className="text-sm font-medium text-slate-700">
        <input
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          value={element.config.label}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              label: event.target.value,
            }))
          }
        />
      </label>
      {'placeholder' in element.config && (
        <input
          className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          placeholder="Placeholder"
          value={element.config.placeholder}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              placeholder: event.target.value,
            }))
          }
        />
      )}
      {'helperText' in element.config && (
        <textarea
          className="min-h-[60px] w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
          placeholder="Helper text"
          value={element.config.helperText ?? ''}
          onChange={(event) =>
            onUpdate(element.id, (config) => ({
              ...config,
              helperText: event.target.value,
            }))
          }
        />
      )}
    </div>
  )

  if (element.type === 'select') {
    return (
      <div className="space-y-3">
        {shared}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Options</p>
          {element.config.options.map((option, optionIdx) => (
            <div key={option.id} className="flex items-center gap-2">
              <input
                className="flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                value={option.label}
                onChange={(event) =>
                  onUpdate(element.id, (config) => {
                    const nextOptions = config.options.map((item: typeof option) => ({ ...item }))
                    nextOptions[optionIdx] = {
                      ...nextOptions[optionIdx],
                      label: event.target.value,
                      value: event.target.value.toLowerCase().replace(/\s+/g, '-'),
                    }
                    return {
                      ...config,
                      options: nextOptions,
                    }
                  })
                }
              />
              <button
                type="button"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500"
                onClick={() =>
                  onUpdate(element.id, (config) => ({
                    ...config,
                    options: config.options.filter((item: typeof option) => item.id !== option.id),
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
      </div>
    )
  }

  if (element.type === 'checkbox') {
    return (
      <div className="space-y-3">
        {shared}
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/20"
            checked={element.config.defaultChecked}
            onChange={(event) =>
              onUpdate(element.id, (config) => ({
                ...config,
                defaultChecked: event.target.checked,
              }))
            }
          />
          Default checked
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/20"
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
  }

  if (element.type === 'number') {
    return (
      <div className="space-y-3">
        {shared}
        <div className="flex gap-3">
          <input
            type="number"
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
        <label className="flex items-center gap-2 text-sm text-slate-600">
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
  }

  return (
    <div className="space-y-3">
      {shared}
      <label className="flex items-center gap-2 text-sm text-slate-600">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/20"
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
}

const CanvasBlock = ({ element, isSelected, onSelect, onDelete, onDuplicate, onUpdate }: CanvasBlockProps) => {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: element.id,
    data: {
      origin: 'canvas',
    },
  })

  const style: CSSProperties = {
    transform: transform ? CSS.Transform.toString(transform) : undefined,
    transition: transition ?? undefined,
  }

  const wrapperClasses = `relative overflow-visible rounded-xl border bg-white p-4 shadow-sm transition sm:rounded-2xl sm:p-6 ${
    isSelected ? 'border-accent ring-2 ring-accent/30' : 'border-slate-200'
  } ${isDragging ? 'opacity-50' : 'opacity-100'}`

  const handleSelect = () => onSelect(element.id)

  return (
    <div ref={setNodeRef} style={style} {...attributes} className="relative overflow-visible">
      <article className={wrapperClasses} onClick={handleSelect} role="presentation">
        <DragHandle listeners={listeners as Record<string, unknown>} />
        <BlockActions id={element.id} onDelete={onDelete} onDuplicate={onDuplicate} />

        {element.type === 'heading' && (
          <EditableHeading element={element} onUpdate={onUpdate} />
        )}

        {element.type === 'paragraph' && (
          <EditableParagraph element={element} onUpdate={onUpdate} />
        )}

        {element.type === 'table' && (
          <EditableTable element={element} onUpdate={onUpdate} />
        )}

        {['text', 'number', 'select', 'checkbox'].includes(element.type) && (
          <EditableField
            element={element as FormElement<'text' | 'number' | 'select' | 'checkbox'>}
            onUpdate={onUpdate}
          />
        )}
      </article>
    </div>
  )
}

/**
 * Visual drop zone that renders and manages builder elements.
 */
export const Canvas = ({ elements, selectedId, onSelect, onDelete, onDuplicate, onUpdate }: CanvasProps) => {
  const { isOver, setNodeRef } = useDroppable({ id: 'canvas-dropzone' })

  const ids = useMemo<UniqueIdentifier[]>(() => elements.map((element) => element.id), [elements])

  return (
    <section className="relative flex min-h-[calc(100vh-11rem)] flex-1 flex-col rounded-xl border border-dashed border-slate-300 bg-canvas/60 p-3 sm:rounded-3xl sm:p-6">
      <header className="mb-3 flex items-center justify-between sm:mb-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 sm:text-2xl">Canvas</h2>
          <p className="text-xs text-slate-500 sm:text-sm">Drag components here and start customising.</p>
        </div>
      </header>

      <div
        ref={setNodeRef}
        className={`flex-1 space-y-4 overflow-y-auto rounded-2xl border border-transparent bg-white/60 p-4 pl-12 sm:pl-16 transition ${
          isOver ? 'border-accent/50 bg-accent/5' : ''
        }`}
      >
        {elements.length === 0 && (
          <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white/60 p-10 text-center">
            <p className="text-lg font-semibold text-slate-600">Drop components to get started</p>
            <p className="mt-2 max-w-sm text-sm text-slate-500">
              Drag items from the left sidebar or click them to auto-add into your layout.
            </p>
          </div>
        )}

        {elements.length > 0 && (
          <SortableContext items={ids} strategy={verticalListSortingStrategy}>
            <div className="flex flex-col gap-6">
              {elements.map((element) => (
                <CanvasBlock
                  key={element.id}
                  element={element}
                  isSelected={selectedId === element.id}
                  onSelect={onSelect}
                  onDelete={onDelete}
                  onDuplicate={onDuplicate}
                  onUpdate={onUpdate}
                />
              ))}
            </div>
          </SortableContext>
        )}
      </div>
    </section>
  )
}

export default Canvas
