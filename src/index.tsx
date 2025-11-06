// Main entry point for the npm package
export { FormBuilder } from './FormBuilder'
export { useFormBuilder } from './hooks/useFormBuilder'
export { Canvas } from './components/Canvas'
export { Preview } from './components/Preview'
export { Sidebar } from './components/Sidebar'
export { PropertiesPanel } from './components/PropertiesPanel'

// Export types
export type {
  BuilderElementType,
  FormElementConfigMap,
  FormElementMap,
  AnyFormElement,
  FormElement,
  SelectOption,
  UseFormBuilderReturn,
  UseFormBuilderOptions,
} from './hooks/useFormBuilder'

// Export FormBuilder props
export type { FormBuilderProps } from './FormBuilder'

