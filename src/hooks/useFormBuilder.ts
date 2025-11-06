import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { arrayMove } from '@dnd-kit/sortable'

/**
 * Supported element identifiers for the builder palette.
 */
export type BuilderElementType =
  | 'heading'
  | 'paragraph'
  | 'table'
  | 'text'
  | 'number'
  | 'select'
  | 'checkbox'

export interface SelectOption {
  id: string
  label: string
  value: string
}

export interface FormElementConfigMap {
  heading: {
    text: string
    level: 'h1' | 'h2' | 'h3'
    align: 'left' | 'center' | 'right'
  }
  paragraph: {
    text: string
    align: 'left' | 'center' | 'right'
  }
  table: {
    rows: number
    columns: number
    data: string[][]
    showHeader: boolean
  }
  text: {
    label: string
    placeholder: string
    required: boolean
    minLength?: number
    maxLength?: number
    helperText?: string
  }
  number: {
    label: string
    placeholder: string
    required: boolean
    min?: number
    max?: number
    step?: number | null
    helperText?: string
  }
  select: {
    label: string
    placeholder: string
    required: boolean
    options: SelectOption[]
    helperText?: string
  }
  checkbox: {
    label: string
    required: boolean
    defaultChecked: boolean
    helperText?: string
  }
}

export type FormElementMap = {
  [K in BuilderElementType]: {
    id: string
    type: K
    config: FormElementConfigMap[K]
  }
}

export type AnyFormElement = FormElementMap[BuilderElementType]

export type FormElement<T extends BuilderElementType = BuilderElementType> =
  FormElementMap[T]

type ElementsUpdater = (draft: AnyFormElement[]) => AnyFormElement[]

const DEFAULT_STORAGE_KEY = 'custom-form-builder-schema'
const HISTORY_LIMIT = 50

const hasStructuredClone = typeof globalThis.structuredClone === 'function'

const deepClone = <T,>(value: T): T => {
  if (hasStructuredClone) {
    return globalThis.structuredClone(value)
  }
  return JSON.parse(JSON.stringify(value)) as T
}

const elementsEqual = (a: AnyFormElement[], b: AnyFormElement[]) =>
  JSON.stringify(a) === JSON.stringify(b)

const createId = () =>
  typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2, 10)}`

const createDefaultTableData = (rows: number, columns: number): string[][] => {
  return Array.from({ length: rows }, (_, rowIdx) =>
    Array.from({ length: columns }, (_, colIdx) =>
      rowIdx === 0 ? `Header ${colIdx + 1}` : `Row ${rowIdx} Cell ${colIdx + 1}`,
    ),
  )
}

const createDefaultElement = (type: BuilderElementType): AnyFormElement => {
  switch (type) {
    case 'heading':
      return {
        id: createId(),
        type,
        config: {
          text: 'Page Title',
          level: 'h1',
          align: 'left',
        },
      }
    case 'paragraph':
      return {
        id: createId(),
        type,
        config: {
          text: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
          align: 'left',
        },
      }
    case 'table':
      return {
        id: createId(),
        type,
        config: {
          rows: 3,
          columns: 3,
          data: createDefaultTableData(3, 3),
          showHeader: true,
        },
      }
    case 'text':
      return {
        id: createId(),
        type,
        config: {
          label: 'Text Input',
          placeholder: 'Enter text',
          required: false,
          helperText: '',
        },
      }
    case 'number':
      return {
        id: createId(),
        type,
        config: {
          label: 'Number Input',
          placeholder: 'Enter number',
          required: false,
          min: undefined,
          max: undefined,
          step: 1,
          helperText: '',
        },
      }
    case 'select':
      return {
        id: createId(),
        type,
        config: {
          label: 'Select Option',
          placeholder: 'Choose an option',
          required: false,
          options: [
            { id: createId(), label: 'Option A', value: 'option-a' },
            { id: createId(), label: 'Option B', value: 'option-b' },
          ],
          helperText: '',
        },
      }
    case 'checkbox':
      return {
        id: createId(),
        type,
        config: {
          label: 'Accept terms',
          required: false,
          defaultChecked: false,
          helperText: '',
        },
      }
    default: {
      throw new Error('Unsupported element type')
    }
  }
}

const normalizeTableDimensions = (element: AnyFormElement) => {
  if (element.type !== 'table') return element

  const tableElement = element as FormElement<'table'>
  const { rows, columns, data } = tableElement.config
  const nextData = data
    .slice(0, rows)
    .map((row) => row.slice(0, columns))

  // Ensure we always have the correct number of rows
  while (nextData.length < rows) {
    const rowIdx = nextData.length
    nextData.push(
      Array.from({ length: columns }, (_, colIdx) =>
        rowIdx === 0
          ? `Header ${colIdx + 1}`
          : `Row ${rowIdx} Cell ${colIdx + 1}`,
      ),
    )
  }

  // Ensure each row has the correct number of columns
  for (let rowIdx = 0; rowIdx < rows; rowIdx += 1) {
    const row = nextData[rowIdx]
    while (row.length < columns) {
      row.push(
        rowIdx === 0
          ? `Header ${row.length + 1}`
          : `Row ${rowIdx} Cell ${row.length + 1}`,
      )
    }
  }

  return {
    ...tableElement,
    config: {
      ...tableElement.config,
      data: nextData,
    },
  }
}

const loadInitialElements = (storageKey?: string): AnyFormElement[] => {
  if (typeof window === 'undefined' || !storageKey) return []
  const stored = window.localStorage.getItem(storageKey)
  if (!stored) return []
  try {
    const parsed = JSON.parse(stored) as AnyFormElement[]
    if (Array.isArray(parsed)) {
      return parsed
    }
  } catch (error) {
    console.warn('[FormBuilder] Failed to parse stored schema', error)
  }
  return []
}

export interface UseFormBuilderOptions {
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
   * Initial schema to load
   */
  initialSchema?: AnyFormElement[]
}

export const useFormBuilder = (options: UseFormBuilderOptions = {}) => {
  const {
    persistToLocalStorage = true,
    storageKey = DEFAULT_STORAGE_KEY,
    initialSchema,
  } = options

  const [elements, setElements] = useState<AnyFormElement[]>(() => {
    if (initialSchema) {
      return deepClone(initialSchema)
    }
    if (persistToLocalStorage) {
      return loadInitialElements(storageKey)
    }
    return []
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [canUndo, setCanUndo] = useState(false)
  const [canRedo, setCanRedo] = useState(false)

  const historyRef = useRef<AnyFormElement[][]>([])
  const futureRef = useRef<AnyFormElement[][]>([])

  // Update undo/redo state whenever history changes
  const updateHistoryState = useCallback(() => {
    setCanUndo(historyRef.current.length > 0)
    setCanRedo(futureRef.current.length > 0)
  }, [])

  /**
   * Persist schema changes with a small debounce window.
   */
  useEffect(() => {
    if (typeof window === 'undefined' || !persistToLocalStorage) return
    const handle = window.setTimeout(() => {
      window.localStorage.setItem(storageKey, JSON.stringify(elements))
    }, 150)

    return () => window.clearTimeout(handle)
  }, [elements, persistToLocalStorage, storageKey])

  /**
   * Reset selection when the currently selected element disappears.
   */
  useEffect(() => {
    if (!selectedId) return
    const exists = elements.some((element) => element.id === selectedId)
    if (!exists) {
      setSelectedId(null)
    }
  }, [elements, selectedId])

  /**
   * Initialize history state on mount
   */
  useEffect(() => {
    updateHistoryState()
  }, [updateHistoryState])

  const setElementsWithHistory = useCallback(
    (updater: ElementsUpdater) => {
      setElements((previous) => {
        const workingCopy = deepClone(previous)
        const nextDraft = updater(workingCopy)
        const nextElements = nextDraft ?? workingCopy

        if (elementsEqual(previous, nextElements)) {
          return previous
        }

        historyRef.current.push(previous)
        if (historyRef.current.length > HISTORY_LIMIT) {
          historyRef.current.shift()
        }
        futureRef.current = []
        updateHistoryState()

        return nextElements
      })
    },
    [updateHistoryState],
  )

  const addElement = useCallback(
    (type: BuilderElementType, index?: number) => {
      const element = createDefaultElement(type)

      setElementsWithHistory((draft) => {
        const insertionIndex =
          typeof index === 'number' && index >= 0 && index <= draft.length
            ? index
            : draft.length
        draft.splice(insertionIndex, 0, element)
        return draft
      })

      setSelectedId(element.id)
      return element
    },
    [setElementsWithHistory],
  )

  const updateElementConfig = useCallback(
    <T extends BuilderElementType>(
      elementId: string,
      producer: (config: FormElementConfigMap[T]) => FormElementConfigMap[T],
    ) => {
      setElementsWithHistory((draft) => {
        const index = draft.findIndex((item) => item.id === elementId)
        if (index === -1) return draft
        const element = draft[index] as FormElement<T>
        const nextConfig = producer(deepClone(element.config))
        const nextElement = normalizeTableDimensions({
          ...element,
          config: nextConfig as FormElementConfigMap[T],
        } as AnyFormElement)

        draft[index] = nextElement
        return draft
      })
    },
    [setElementsWithHistory],
  )

  const deleteElement = useCallback(
    (elementId: string) => {
      setElementsWithHistory((draft) => {
        const index = draft.findIndex((item) => item.id === elementId)
        if (index === -1) return draft
        draft.splice(index, 1)
        return draft
      })
      setSelectedId((prev) => (prev === elementId ? null : prev))
    },
    [setElementsWithHistory],
  )

  const duplicateElement = useCallback(
    (elementId: string) => {
      const original = elements.find((item) => item.id === elementId)
      if (!original) return null
      let duplicate: AnyFormElement
      switch (original.type) {
        case 'select': {
          const cloned = deepClone(original as FormElement<'select'>)
          duplicate = {
            ...cloned,
            id: createId(),
            config: {
              ...cloned.config,
              options: cloned.config.options.map((option) => ({
                ...option,
                id: createId(),
              })),
            },
          }
          break
        }
        case 'table': {
          const cloned = deepClone(original as FormElement<'table'>)
          duplicate = {
            ...cloned,
            id: createId(),
            config: {
              ...cloned.config,
              data: cloned.config.data.map((row) => row.slice()),
            },
          }
          break
        }
        default: {
          const cloned = deepClone(original)
          duplicate = {
            ...cloned,
            id: createId(),
          }
          break
        }
      }

      setElementsWithHistory((draft) => {
        const index = draft.findIndex((item) => item.id === elementId)
        draft.splice(index + 1, 0, duplicate)
        return draft
      })
      setSelectedId(duplicate.id)
      return duplicate
    },
    [elements, setElementsWithHistory],
  )

  const moveElement = useCallback(
    (activeId: string, overId: string) => {
      if (activeId === overId) return

      setElementsWithHistory((draft) => {
        const oldIndex = draft.findIndex((item) => item.id === activeId)
        const newIndex = draft.findIndex((item) => item.id === overId)
        if (oldIndex === -1 || newIndex === -1) return draft
        const reordered = arrayMove(draft, oldIndex, newIndex)
        return reordered
      })
    },
    [setElementsWithHistory],
  )

  const selectElement = useCallback((elementId: string | null) => {
    setSelectedId(elementId)
  }, [])

  const clearCanvas = useCallback(() => {
    setElementsWithHistory(() => [])
    setSelectedId(null)
  }, [setElementsWithHistory])

  const undo = useCallback(() => {
    setElements((current) => {
      const previous = historyRef.current.pop()
      if (!previous) {
        return current
      }
      futureRef.current.push(current)
      updateHistoryState()
      return previous
    })
  }, [updateHistoryState])

  const redo = useCallback(() => {
    setElements((current) => {
      const next = futureRef.current.pop()
      if (!next) {
        return current
      }
      historyRef.current.push(current)
      updateHistoryState()
      return next
    })
  }, [updateHistoryState])

  const exportSchema = useCallback(() => deepClone(elements), [elements])

  const loadSchema = useCallback(
    (payload: AnyFormElement[]) => {
      setElements(() => deepClone(payload))
      historyRef.current = []
      futureRef.current = []
      setSelectedId(null)
      updateHistoryState()
    },
    [updateHistoryState],
  )

  const selectedElement = useMemo(
    () => elements.find((element) => element.id === selectedId) ?? null,
    [elements, selectedId],
  )

  return {
    elements,
    selectedId,
    selectedElement,
    selectElement,
    addElement,
    updateElementConfig,
    deleteElement,
    duplicateElement,
    moveElement,
    clearCanvas,
    undo,
    redo,
    canUndo,
    canRedo,
    exportSchema,
    loadSchema,
  }
}

export type UseFormBuilderReturn = ReturnType<typeof useFormBuilder>
