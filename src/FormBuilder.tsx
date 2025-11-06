import { useState, useEffect } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragStartEvent, DragEndEvent } from '@dnd-kit/core'
import { Sidebar } from './components/Sidebar'
import { Canvas } from './components/Canvas'
import { PropertiesPanel } from './components/PropertiesPanel'
import { Preview } from './components/Preview'
import { useFormBuilder } from './hooks/useFormBuilder'
import type { BuilderElementType } from './hooks/useFormBuilder'

const paletteLabels: Record<BuilderElementType, string> = {
  heading: 'Heading',
  paragraph: 'Paragraph',
  table: 'Table',
  text: 'Text Input',
  number: 'Number Input',
  select: 'Select Dropdown',
  checkbox: 'Checkbox',
}

export interface FormBuilderProps {
  /**
   * Initial schema to load
   */
  initialSchema?: ReturnType<typeof useFormBuilder>['elements']
  /**
   * Callback when schema changes
   */
  onSchemaChange?: (schema: ReturnType<typeof useFormBuilder>['elements']) => void
  /**
   * Whether to persist schema to localStorage
   * @default true
   */
  persistToLocalStorage?: boolean
  /**
   * Custom storage key for localStorage
   * @default 'custom-form-builder-schema'
   */
  storageKey?: string
  /**
   * Show preview mode by default
   * @default false
   */
  defaultPreviewMode?: boolean
  /**
   * Custom className for the root container
   */
  className?: string
}

export const FormBuilder = ({
  initialSchema,
  onSchemaChange,
  persistToLocalStorage = true,
  storageKey,
  defaultPreviewMode = false,
}: FormBuilderProps) => {
  // Initialise builder state & helpers
  const {
    elements,
    selectedElement,
    selectedId,
    selectElement,
    addElement,
    deleteElement,
    duplicateElement,
    updateElementConfig,
    moveElement,
    undo,
    redo,
    canUndo,
    canRedo,
    clearCanvas,
    exportSchema,
  } = useFormBuilder({
    persistToLocalStorage,
    storageKey,
    initialSchema,
  })

  const [isPreview, setIsPreview] = useState(defaultPreviewMode)
  const [activePaletteType, setActivePaletteType] = useState<BuilderElementType | null>(null)
  const [showSidebar, setShowSidebar] = useState(true)
  const [showProperties, setShowProperties] = useState(true)

  // Notify parent of schema changes
  useEffect(() => {
    if (onSchemaChange) {
      onSchemaChange(elements)
    }
  }, [elements, onSchemaChange])

  // Auto-open properties panel on mobile when element is selected
  useEffect(() => {
    if (selectedElement && window.innerWidth < 640) {
      setShowProperties(true)
    }
  }, [selectedElement])

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
  )

  // Handle drag start: capture palette drag for overlay & auto-select dragged canvas blocks
  const handleDragStart = (event: DragStartEvent) => {
    const origin = event.active.data.current?.origin
    if (origin === 'palette') {
      setActivePaletteType(event.active.data.current?.type ?? null)
    }
    if (origin === 'canvas') {
      selectElement(String(event.active.id))
    }
  }

  // Handle drag end: drop from palette adds new block; canvas items reorder
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    const origin = active.data.current?.origin as 'palette' | 'canvas' | undefined
    const activeType = active.data.current?.type as BuilderElementType | undefined
    const activeId = String(active.id)

    setActivePaletteType(null)

    if (!over) {
      return
    }

    const overId = String(over.id)

    if (origin === 'palette' && activeType) {
      const insertionIndex = elements.findIndex((item) => item.id === overId)
      addElement(activeType, insertionIndex >= 0 ? insertionIndex : undefined)
      return
    }

    if (origin === 'canvas') {
      if (overId === 'canvas-dropzone') {
        const lastId = elements.length > 0 ? elements[elements.length - 1]?.id : null
        if (lastId && lastId !== activeId) {
          moveElement(activeId, lastId)
        }
        return
      }

      if (activeId !== overId) {
        moveElement(activeId, overId)
      }
    }
  }

  const handleAddFromPalette = (type: BuilderElementType) => {
    const added = addElement(type)
    selectElement(added.id)
  }

  const handleUpdateConfig = (id: string, producer: (config: any) => any) => {
    updateElementConfig(id, producer as (config: any) => any)
  }

  const handleTogglePreview = () => {
    setIsPreview((prev) => {
      if (!prev) {
        selectElement(null)
      }
      return !prev
    })
  }

  const handleExportJson = () => {
    const schema = exportSchema()
    const blob = new Blob([JSON.stringify(schema, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'form-builder-schema.json'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <header className="flex flex-col gap-3 border-b border-slate-200 bg-white px-4 py-4 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Custom Form Builder</p>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Drag &amp; Drop Page + Form Builder</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              isPreview ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
            }`}
            onClick={handleTogglePreview}
          >
            {isPreview ? 'Back to Edit' : 'Preview Mode'}
          </button>
          <button
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              canUndo ? 'bg-white text-slate-700 hover:bg-slate-100' : 'bg-white text-slate-400'
            }`}
            onClick={undo}
            disabled={!canUndo}
          >
            Undo
          </button>
          <button
            type="button"
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              canRedo ? 'bg-white text-slate-700 hover:bg-slate-100' : 'bg-white text-slate-400'
            }`}
            onClick={redo}
            disabled={!canRedo}
          >
            Redo
          </button>
          <button
            type="button"
            className="rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            onClick={clearCanvas}
          >
            Clear
          </button>
          <button
            type="button"
            className="rounded-full bg-accent px-3 py-2 text-xs font-semibold text-white shadow-md shadow-accent/30 transition hover:bg-accent/90 sm:px-4 sm:text-sm"
            onClick={handleExportJson}
          >
            <span className="hidden sm:inline">Export JSON</span>
            <span className="sm:hidden">Export</span>
          </button>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <main className="relative flex flex-1 gap-2 p-2 sm:gap-4 sm:p-4">
          {/* Mobile Sidebar Toggle */}
          {!isPreview && (
            <button
              type="button"
              onClick={() => setShowSidebar(!showSidebar)}
              className="fixed left-2 top-20 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-sidebar text-white shadow-lg sm:hidden"
              aria-label="Toggle sidebar"
            >
              {showSidebar ? '✕' : '☰'}
            </button>
          )}

          {/* Sidebar - Toggleable on mobile, always visible on desktop */}
          {!isPreview && (
            <div
              className={`fixed left-0 top-16 z-40 h-[calc(100vh-4rem)] w-72 overflow-x-hidden overflow-y-auto bg-transparent shadow-xl transition-transform sm:relative sm:top-0 sm:z-auto sm:h-auto sm:shadow-soft ${
                showSidebar ? 'translate-x-0' : '-translate-x-full sm:translate-x-0'
              }`}
            >
              <Sidebar onAdd={handleAddFromPalette} disabled={isPreview} />
            </div>
          )}

          {/* Mobile overlay when sidebar is open */}
          {showSidebar && !isPreview && (
            <div
              className="fixed inset-0 z-30 bg-black/50 sm:hidden"
              onClick={() => setShowSidebar(false)}
            />
          )}

          {/* Canvas/Preview - Main content area */}
          <div className="flex-1">
            {isPreview ? (
              <Preview elements={elements} />
            ) : (
              <Canvas
                elements={elements}
                selectedId={selectedId}
                onSelect={selectElement}
                onDelete={deleteElement}
                onDuplicate={duplicateElement}
                onUpdate={handleUpdateConfig}
              />
            )}
          </div>

          {/* Mobile Properties Toggle */}
          {!isPreview && selectedElement && (
            <button
              type="button"
              onClick={() => setShowProperties(!showProperties)}
              className="fixed right-2 top-20 z-50 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-white shadow-lg sm:hidden"
              aria-label="Toggle properties"
            >
              {showProperties ? '✕' : '⚙'}
            </button>
          )}

          {/* Properties Panel - Toggleable on mobile, always visible on desktop when element selected */}
          {!isPreview && (
            <div
              className={`fixed right-0 top-16 z-40 h-[calc(100vh-4rem)] w-80 bg-panel shadow-xl transition-transform sm:relative sm:top-0 sm:z-auto sm:shadow-soft ${
                showProperties && selectedElement
                  ? 'translate-x-0'
                  : 'translate-x-full sm:translate-x-0'
              } ${!selectedElement ? 'hidden sm:block' : ''}`}
            >
              <PropertiesPanel
                element={selectedElement}
                onUpdate={handleUpdateConfig}
                onDelete={deleteElement}
                onDuplicate={duplicateElement}
              />
            </div>
          )}

          {/* Mobile overlay when properties is open */}
          {showProperties && !isPreview && selectedElement && (
            <div
              className="fixed inset-0 z-30 bg-black/50 sm:hidden"
              onClick={() => setShowProperties(false)}
            />
          )}
        </main>

        <DragOverlay>
          {activePaletteType && (
            <div className="w-56 rounded-2xl border border-accent bg-white p-4 text-center shadow-xl">
              <p className="text-sm font-semibold text-accent">{paletteLabels[activePaletteType]}</p>
              <p className="mt-1 text-xs text-slate-500">Release to drop onto the canvas</p>
            </div>
          )}
        </DragOverlay>
      </DndContext>
    </div>
  )
}

