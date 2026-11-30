import { useCallback, useState } from 'react'
import { ChevronDown, Database } from 'lucide-react'
import type { Table, TableDraft } from '../../types/table'
import { tableKey, countChanges, isView } from '../../lib/tableState'
import { TableListItem } from '../molecules/TableListItem'
import { ContextMenu, SidebarLabel, SidebarNav } from '@mnml-tools/ui'

type Props = {
  tables: Table[]
  search: string
  active: string
  pending: Record<string, TableDraft>
  disabled: boolean
  onCopy: (table: Table) => void
  onExport: (table: Table) => void
  onDelete: (table: Table) => void
  onOpen: (table: Table) => void
}

export function TableList({ tables, search, active, pending, disabled, onOpen, onCopy, onExport, onDelete }: Props) {
  const [menu, setMenu] = useState<{ table: Table; x: number; y: number }>()
  const dismissMenu = useCallback(() => setMenu(undefined), [])
  const filter = search.toLowerCase()
  const schemas = new Map<string, Table[]>()

  for (const table of tables) {
    if (!`${table.schema}.${table.name}`.toLowerCase().includes(filter)) continue

    const group = schemas.get(table.schema) ?? []
    group.push(table)
    schemas.set(table.schema, group)
  }

  const items = (list: Table[]) =>
    list.map((table) => (
      <TableListItem
        key={tableKey(table)}
        table={table}
        active={active === tableKey(table)}
        dirty={countChanges(pending[tableKey(table)]) > 0}
        disabled={disabled}
        onOpen={onOpen}
        onContextMenu={(event) => {
          event.preventDefault()
          if (disabled) return

          const rect = event.currentTarget.getBoundingClientRect()
          setMenu({ table, x: event.clientX || rect.left, y: event.clientY || rect.bottom })
        }}
      />
    ))

  // Views are read-only here, so they only offer actions that cannot change the database.
  const actions = (table: Table) =>
    isView(table)
      ? [{ label: 'Copy view name', action: onCopy }]
      : [
          { label: 'Copy table name', action: onCopy },
          { label: 'Export table as .sql file', action: onExport },
          { label: 'Delete table', action: onDelete }
        ]

  return (
    <SidebarNav>
      {!schemas.size && <SidebarLabel>{filter ? 'No matching tables or views' : 'No tables or views'}</SidebarLabel>}
      {[...schemas].map(([schema, group]) => (
        <details className="catalog-schema" key={JSON.stringify([schema, filter])} open>
          <summary>
            <ChevronDown size={13} aria-hidden="true" />
            <Database size={14} aria-hidden="true" />
            <span>{schema || 'Tables'}</span>
          </summary>
          <div className="catalog-schema-items">{items(group)}</div>
        </details>
      ))}
      {menu && (
        <ContextMenu
          key={tableKey(menu.table)}
          label={`Actions for ${menu.table.name}`}
          className="tab-context-menu"
          x={menu.x}
          y={menu.y}
          onDismiss={dismissMenu}
          items={actions(menu.table).map(({ label, action }) => ({
            label,
            disabled,
            onSelect: () => {
              dismissMenu()
              action(menu.table)
            }
          }))}
        />
      )}
    </SidebarNav>
  )
}
