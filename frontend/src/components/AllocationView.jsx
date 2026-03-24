const BASE_COLUMNS = [
  'SKU',
  'Site',
  'SKU Desc',
  'Site Desc',
  'Site Type',
  'Figure Name',
  'Category',
]

function cellClass(column, value) {
  if (column === 'Figure Name') return 'cell-figure'
  if (column === 'Site Type') return value === 'Factory' ? 'cell-factory' : 'cell-site'
  if (column === 'Category') return 'cell-category'
  return ''
}

export default function AllocationView({ rows, weekColumns, loading }) {
  const columns = [...BASE_COLUMNS, ...weekColumns]

  return (
    <section className="panel">
      <div className="section-heading">
        <div>
          <p className="panel-title">Allocation Table</p>
          <p className="panel-subtitle">
            Direct workbook-style network overview with weekly metric columns.
          </p>
        </div>
        <span className="row-count">{loading ? 'Loading...' : `${rows.length} rows`}</span>
      </div>

      <div className="table-wrap tall-table">
        <table>
          <thead>
            <tr>
              {columns.map((column) => (
                <th key={column}>{column}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, 160).map((row, index) => (
              <tr key={`${row.SKU || 'blank'}-${row.Site || 'blank'}-${row['Figure Name']}-${index}`}>
                {columns.map((column) => (
                  <td key={column} className={cellClass(column, row[column])}>
                    {row[column] || '-'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > 160 && (
        <p className="table-note">
          Showing the first 160 rows for readability. Filters narrow the dataset further.
        </p>
      )}
    </section>
  )
}
