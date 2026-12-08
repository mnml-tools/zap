import { useRef, type MouseEvent } from 'react'

type Props = {
  column: string
  width?: number
  onResize: (width: number) => void
  onContextMenu?: (event: MouseEvent<HTMLButtonElement>) => void
}

const minimumWidth = 64
const keyboardStep = 16

export function ColumnResizeHandle({ column, width, onResize, onContextMenu }: Props) {
  const drag = useRef<{ pointerId: number; x: number; width: number } | null>(null)

  return (
    <button
      type="button"
      className="column-resize"
      aria-label={`Resize ${column} column`}
      title={`Drag or use arrow keys to resize ${column}`}
      onContextMenu={onContextMenu}
      onPointerDown={(event) => {
        if (event.button !== 0 || drag.current) return

        const header = event.currentTarget.closest('th')
        if (!header) return

        event.preventDefault()
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = { pointerId: event.pointerId, x: event.clientX, width: header.offsetWidth }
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
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return

        const header = event.currentTarget.closest('th')
        if (!header) return

        event.preventDefault()
        const offset = event.key === 'ArrowLeft' ? -keyboardStep : keyboardStep
        onResize(Math.max(minimumWidth, header.offsetWidth + offset))
      }}
    />
  )
}
