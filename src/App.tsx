import { useState } from 'react'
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

const App = () => {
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
  } = useFormBuilder()

  const [isPreview, setIsPreview] = useState(false)
  const [activePaletteType, setActivePaletteType] = useState<BuilderElementType | null>(null)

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
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 shadow-sm">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Custom Form Builder</p>
          <h1 className="text-2xl font-bold text-slate-900">Drag &amp; Drop Page + Form Builder</h1>
        </div>
        <div className="flex items-center gap-2">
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
            className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white shadow-md shadow-accent/30 transition hover:bg-accent/90"
            onClick={handleExportJson}
          >
            Export JSON
          </button>
        </div>
      </header>

      <DndContext
        sensors={sensors}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        <main className="flex flex-1 gap-4 p-4">
          <Sidebar onAdd={handleAddFromPalette} disabled={isPreview} />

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

          {!isPreview && (
            <PropertiesPanel
              element={selectedElement}
              onUpdate={handleUpdateConfig}
              onDelete={deleteElement}
              onDuplicate={duplicateElement}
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

export default App
