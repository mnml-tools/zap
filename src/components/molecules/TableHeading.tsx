import { ChevronRight, Database } from 'lucide-react'
import type { Table } from '../../types/table'
import { TableIcon } from '../atoms/TableIcon'

export function TableHeading({ table }: { table: Table }) {
  return (
    <div className="table-heading">
      <Database size={15} aria-hidden="true" />
      <span>{table.schema || 'Database'}</span>
      <ChevronRight size={13} aria-hidden="true" />
      <TableIcon table={table} size={15} />
      <h2 title={table.name}>{table.name}</h2>
    </div>
  )
}
