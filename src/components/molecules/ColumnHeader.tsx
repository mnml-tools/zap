import { useRef, type MouseEvent } from 'react'
import { ArrowUp, ArrowDown } from 'lucide-react'
import type { TableSort } from '../../types/table'
import { Button } from '@mnml-tools/ui'

type Props = {
  column: string
  width?: number
  onResize: (width: number) => void
  primary: boolean
  reference?: string
  sort?: TableSort
  disabled: boolean
  onContextMenu: (event: MouseEvent<HTMLButtonElement>) => void
  onSort: (column: string) => void
}

const minimumWidth = 64
const keyboardStep = 16

export function ColumnHeader({
  column,
  width,
  onResize,
  primary,
  reference,
  sort,
  disabled,
  onSort,
  onContextMenu
}: Props) {
  const header = useRef<HTMLTableCellElement>(null)
  const drag = useRef<{ pointerId: number; x: number; width: number } | null>(null)

  return (
    <th
      ref={header}
      style={{ width, minWidth: width, maxWidth: width }}
      aria-sort={sort?.column === column ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
    >
      <Button
        className="column-sort"
        disabled={disabled}
        onContextMenu={onContextMenu}
        onClick={() => onSort(column)}
        title={
          sort?.column === column && sort.direction === 'desc'
            ? `Remove sort on ${column}`
            : `Sort ${column} ${sort?.column === column ? 'descending' : 'ascending'}`
        }
      >
        <span className="column-name">{column}</span>
        {primary && (
          <span className="key-label" title="Primary key">
            PK
          </span>
        )}
        {reference && (
          <span className="key-label" title={reference}>
            FK
          </span>
        )}
        {sort?.column === column &&
          (sort.direction === 'asc' ? (
            <ArrowUp size={12} aria-hidden="true" />
          ) : (
            <ArrowDown size={12} aria-hidden="true" />
          ))}
      </Button>
      <button
        type="button"
        className="column-resize"
        aria-label={`Resize ${column} column`}
        title={`Drag or use arrow keys to resize ${column}`}
        onContextMenu={onContextMenu}
        onPointerDown={(event) => {
          if (event.button !== 0 || drag.current || !header.current) return

          event.preventDefault()
          event.currentTarget.setPointerCapture(event.pointerId)
          drag.current = { pointerId: event.pointerId, x: event.clientX, width: header.current.offsetWidth }
        }}
        onPointerMove={(event) => {
          const start = drag.current
          if (start?.pointerId !== event.pointerId) return

          const offset = event.clientX - start.x
          if (offset !== 0 || width !== undefined) onResize(Math.max(minimumWidth, start.width + offset))
        }}
        onLostPointerCapture={(event) => {
          if (drag.current?.pointerId === event.pointerId) drag.current = null
        }}
        onKeyDown={(event) => {
          if (!header.current || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return

          event.preventDefault()
          const offset = event.key === 'ArrowLeft' ? -keyboardStep : keyboardStep
          onResize(Math.max(minimumWidth, header.current.offsetWidth + offset))
        }}
      />
    </th>
  )
}
