import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import type { SubmitHandler } from 'react-hook-form'
import type { AnyFormElement } from '../hooks/useFormBuilder'

interface PreviewProps {
  elements: AnyFormElement[]
}

type PreviewValues = Record<string, any>

const alignmentClassMap: Record<'left' | 'center' | 'right', string> = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
}

const buildDefaults = (elements: AnyFormElement[]): PreviewValues => {
  return elements.reduce<PreviewValues>((result, element) => {
    switch (element.type) {
      case 'text':
        result[element.id] = ''
        break
      case 'number':
        result[element.id] = element.config.min ?? ''
        break
      case 'select':
        result[element.id] = element.config.placeholder ? '' : element.config.options[0]?.value ?? ''
        break
      case 'checkbox':
        result[element.id] = element.config.defaultChecked
        break
      default:
        break
    }
    return result
  }, {})
}

/**
 * Preview renders the schema using react-hook-form so the user can test validation & submission.
 */
export const Preview = ({ elements }: PreviewProps) => {
  const defaultValues = useMemo(() => buildDefaults(elements), [elements])
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PreviewValues>({
    mode: 'onSubmit',
    defaultValues,
  })

  const [lastSubmission, setLastSubmission] = useState<PreviewValues | null>(null)

  useEffect(() => {
    reset(defaultValues)
  }, [defaultValues, reset])

  const onSubmit: SubmitHandler<PreviewValues> = (values) => {
    console.group('[FormBuilder] Submission')
    console.log(JSON.stringify(values, null, 2))
    console.groupEnd()
    setLastSubmission(values)
  }

  if (elements.length === 0) {
    return (
      <section className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center shadow-soft sm:rounded-3xl sm:p-10">
        <h2 className="text-lg font-semibold text-slate-700 sm:text-2xl">No blocks to preview yet</h2>
        <p className="mt-2 max-w-md text-xs text-slate-500 sm:text-sm">
          Switch back to edit mode, drag blocks into the canvas, and come back to preview your page.
        </p>
      </section>
    )
  }

  return (
    <section className="flex flex-1 flex-col gap-4 overflow-y-auto rounded-xl bg-white p-4 shadow-soft sm:gap-6 sm:rounded-3xl sm:p-8">
      <form className="space-y-6" onSubmit={handleSubmit(onSubmit)}>
        {elements.map((element) => {
          if (element.type === 'heading') {
            const HeadingTag = element.config.level
            return (
              <HeadingTag
                key={element.id}
                className={`${
                  element.config.level === 'h1'
                    ? 'text-4xl'
                    : element.config.level === 'h2'
                      ? 'text-3xl'
                      : 'text-2xl'
                } font-semibold text-slate-900 ${alignmentClassMap[element.config.align]}`}
              >
                {element.config.text}
              </HeadingTag>
            )
          }

          if (element.type === 'paragraph') {
            return (
              <p
                key={element.id}
                className={`text-base leading-relaxed text-slate-600 ${alignmentClassMap[element.config.align]}`}
              >
                {element.config.text}
              </p>
            )
          }

          if (element.type === 'table') {
            return (
              <div key={element.id} className="overflow-auto rounded-lg border border-slate-200">
                <table className="w-full border-collapse">
                  <tbody>
                    {element.config.data.map((row, rowIdx) => (
                      <tr key={`preview-row-${rowIdx}`} className={rowIdx === 0 && element.config.showHeader ? 'bg-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-600' : ''}>
                        {row.map((cell, colIdx) => (
                          <td key={`preview-cell-${colIdx}`} className="border border-slate-200 px-4 py-3 text-sm text-slate-700">
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          }

          if (element.type === 'text') {
            return (
              <div key={element.id} className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor={element.id}>
                  {element.config.label}
                  {element.config.required && <span className="ml-1 text-rose-500">*</span>}
                </label>
                <input
                  id={element.id}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder={element.config.placeholder}
                  {...register(element.id, {
                    required: element.config.required ? 'This field is required' : false,
                    minLength:
                      element.config.minLength !== undefined
                        ? {
                            value: element.config.minLength,
                            message: `Minimum length is ${element.config.minLength}`,
                          }
                        : undefined,
                    maxLength:
                      element.config.maxLength !== undefined
                        ? {
                            value: element.config.maxLength,
                            message: `Maximum length is ${element.config.maxLength}`,
                          }
                        : undefined,
                  })}
                />
                {element.config.helperText && (
                  <p className="text-xs text-slate-500">{element.config.helperText}</p>
                )}
                {errors[element.id] && (
                  <p className="text-xs font-medium text-rose-500">{String(errors[element.id]?.message)}</p>
                )}
              </div>
            )
          }

          if (element.type === 'number') {
            return (
              <div key={element.id} className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor={element.id}>
                  {element.config.label}
                  {element.config.required && <span className="ml-1 text-rose-500">*</span>}
                </label>
                <input
                  id={element.id}
                  type="number"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                  placeholder={element.config.placeholder}
                  {...register(element.id, {
                    required: element.config.required ? 'This field is required' : false,
                    valueAsNumber: true,
                    min:
                      element.config.min !== undefined
                        ? {
                            value: element.config.min,
                            message: `Minimum value is ${element.config.min}`,
                          }
                        : undefined,
                    max:
                      element.config.max !== undefined
                        ? {
                            value: element.config.max,
                            message: `Maximum value is ${element.config.max}`,
                          }
                        : undefined,
                  })}
                  step={element.config.step ?? 1}
                />
                {element.config.helperText && (
                  <p className="text-xs text-slate-500">{element.config.helperText}</p>
                )}
                {errors[element.id] && (
                  <p className="text-xs font-medium text-rose-500">{String(errors[element.id]?.message)}</p>
                )}
              </div>
            )
          }

          if (element.type === 'select') {
            return (
              <div key={element.id} className="flex flex-col gap-2">
                <label className="text-sm font-semibold text-slate-700" htmlFor={element.id}>
                  {element.config.label}
                  {element.config.required && <span className="ml-1 text-rose-500">*</span>}
                </label>
                <select
                  id={element.id}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm text-slate-700 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-50 disabled:text-slate-500"
                  {...register(element.id, {
                    required: element.config.required ? 'Please choose an option' : false,
                  })}
                  defaultValue=""
                >
                  {element.config.placeholder && (
                    <option value="" disabled>
                      {element.config.placeholder}
                    </option>
                  )}
                  {element.config.options.map((option) => (
                    <option key={option.id} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {element.config.helperText && (
                  <p className="text-xs text-slate-500">{element.config.helperText}</p>
                )}
                {errors[element.id] && (
                  <p className="text-xs font-medium text-rose-500">{String(errors[element.id]?.message)}</p>
                )}
              </div>
            )
          }

          if (element.type === 'checkbox') {
            return (
              <fieldset key={element.id} className="rounded-lg border border-slate-300 px-4 py-3">
                <label className="flex items-center gap-3 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-2 focus:ring-blue-500/20"
                    defaultChecked={element.config.defaultChecked}
                    {...register(element.id, {
                      required: element.config.required ? 'This must be checked' : false,
                    })}
                  />
                  <span>
                    {element.config.label}
                    {element.config.required && <span className="ml-1 text-rose-500">*</span>}
                  </span>
                </label>
                {element.config.helperText && (
                  <p className="mt-2 text-xs text-slate-500">{element.config.helperText}</p>
                )}
                {errors[element.id] && (
                  <p className="mt-2 text-xs font-medium text-rose-500">{String(errors[element.id]?.message)}</p>
                )}
              </fieldset>
            )
          }

          return null
        })}

        <div className="flex items-center justify-end gap-3">
          <button
            type="button"
            className="rounded-full border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-600"
            onClick={() => reset(defaultValues)}
          >
            Reset
          </button>
          <button
            type="submit"
            className="rounded-full bg-accent px-5 py-2 text-sm font-semibold text-white shadow-md shadow-accent/30 transition hover:bg-accent/90"
          >
            Submit
          </button>
        </div>
      </form>

      {lastSubmission && (
        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <header className="mb-2 flex items-center justify-between text-sm font-semibold text-slate-600">
            <span>Last submission (JSON)</span>
            <span className="text-xs uppercase tracking-wide text-slate-400">Console logs match</span>
          </header>
          <pre className="max-h-64 overflow-auto rounded bg-white p-4 text-xs text-slate-700">
            {JSON.stringify(lastSubmission, null, 2)}
          </pre>
        </section>
      )}
    </section>
  )
}

export default Preview
