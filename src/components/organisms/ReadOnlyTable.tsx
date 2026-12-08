import type { ClipboardEvent, KeyboardEvent } from 'react'
import { ContextMenu, ErrorDialog } from '@mnml-tools/ui'
import { useColumnSelection } from '../../hooks/useColumnSelection'
import { NullValue } from '../atoms/NullValue'
import { ColumnResizeHandle } from '../molecules/ColumnResizeHandle'

type Props = {
  columns: string[]
  rows: (string | null)[][]
  selectable?: boolean
  columnWidths?: Record<number, number>
  onResizeColumn?: (column: number, width: number) => void
}

const cellMovement: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1]
}

export function ReadOnlyTable({ columns, rows, selectable = false, columnWidths, onResizeColumn }: Props) {
  const selection = useColumnSelection(rows)
  const { menu } = selection
  const rowCount = menu ? Math.abs(menu.range.end - menu.range.anchor) + 1 : 0

  function copyCell(event: ClipboardEvent<HTMLTableElement>) {
    const cell = event.target
    if (!(cell instanceof HTMLTableCellElement) || cell.cellIndex < 1 || window.getSelection()?.isCollapsed === false)
      return

    const row = cell.parentElement as HTMLTableRowElement
    event.clipboardData.setData('text/plain', rows[row.sectionRowIndex][cell.cellIndex - 1] ?? 'NULL')
    event.preventDefault()
  }

  function moveCell(event: KeyboardEvent<HTMLTableElement>) {
    const cell = event.target
    const movement = cellMovement[event.key]
    if (
      !movement ||
      !(cell instanceof HTMLTableCellElement) ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      (event.shiftKey && !movement[0])
    )
      return

    const row = cell.parentElement as HTMLTableRowElement
    const [rowOffset, columnOffset] = movement
    const column = cell.cellIndex + columnOffset
    if (column < 0) return

    const next = event.currentTarget.tBodies[0].rows[row.sectionRowIndex + rowOffset]?.cells[column]
    if (!next) return

    event.preventDefault()
    if (event.shiftKey) {
      if (column === 0) {
        if (!selection.includesRow(row.sectionRowIndex)) selection.selectRow(0, row.sectionRowIndex)
        selection.selectRow(0, row.sectionRowIndex + rowOffset, true)
      } else {
        if (!selection.includes(column - 1, row.sectionRowIndex)) selection.selectCell(column - 1, row.sectionRowIndex)
        selection.selectCell(column - 1, row.sectionRowIndex + rowOffset, true)
      }
    } else if (column > 0) {
      selection.selectCell(column - 1, row.sectionRowIndex + rowOffset)
    }

    next.focus()
  }

  return (
    <>
      <table
        className={selectable ? 'selectable-results selectable-table' : undefined}
        onCopy={selectable ? copyCell : undefined}
        onKeyDown={selectable ? moveCell : undefined}
      >
        <thead>
          <tr>
            <th className="row-number">#</th>
            {columns.map((column, index) => {
              const width = columnWidths?.[index]

              return (
                <th key={index} style={{ width, minWidth: width, maxWidth: width }}>
                  {column}
                  {onResizeColumn && (
                    <ColumnResizeHandle
                      column={column}
                      width={width}
                      onResize={(width) => onResizeColumn(index, width)}
                    />
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index} data-row-selected={selectable && selection.includesRow(index)}>
              <td
                className={selectable ? 'row-number row-selector' : 'row-number'}
                tabIndex={selectable ? -1 : undefined}
                aria-label={selectable ? `Select row ${index + 1}` : undefined}
                onPointerDown={selectable ? (event) => selection.start(event, 0, index, 'rows') : undefined}
                onPointerEnter={selectable ? (event) => selection.extend(event, 0, index, 'rows') : undefined}
                onContextMenu={selectable ? (event) => selection.openMenu(event, 0, index, true) : undefined}
                onKeyDown={
                  selectable
                    ? (event) => {
                        if (event.key === ' ' || event.key === 'Enter') {
                          event.preventDefault()
                          selection.selectRow(0, index, event.shiftKey)
                        }
                      }
                    : undefined
                }
              >
                {index + 1}
              </td>
              {row.map((value, column) => {
                const width = columnWidths?.[column]

                return (
                  <td
                    key={column}
                    style={{ width, minWidth: width, maxWidth: width }}
                    title={value ?? 'NULL'}
                    onPointerDown={
                      selectable
                        ? (event) => {
                            if (event.altKey) {
                              selection.clear()
                            } else {
                              selection.start(event, column, index)
                            }
                          }
                        : undefined
                    }
                    data-selected={selectable && selection.includes(column, index)}
                    onPointerEnter={selectable ? (event) => selection.extend(event, column, index) : undefined}
                    onContextMenu={
                      selectable
                        ? (event) => {
                            if (window.getSelection()?.isCollapsed !== false) selection.openMenu(event, column, index)
                          }
                        : undefined
                    }
                    tabIndex={selectable ? (index === 0 && column === 0 ? 0 : -1) : undefined}
                  >
                    {value === null ? <NullValue /> : value}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {menu && (
        <ContextMenu
          label="Query result row actions"
          className="tab-context-menu"
          x={menu.x}
          y={menu.y}
          trigger={menu.trigger}
          onDismiss={selection.dismissMenu}
          items={[
            ...(menu.range.mode === 'cells'
              ? [
                  {
                    label: 'Copy All Column Values',
                    onSelect: () => selection.copy({ ...menu.range, anchor: 0, end: rows.length - 1 })
                  }
                ]
              : []),
            {
              label: rowCount === 1 ? 'Copy Row' : `Copy ${rowCount} Rows`,
              onSelect: () => selection.copy({ ...menu.range, mode: 'rows' })
            }
          ]}
        />
      )}
      {selection.error && (
        <ErrorDialog title="Clipboard error" message={selection.error} onDismiss={selection.dismissError} />
      )}
    </>
  )
}
