import { Button, Empty, Grid, Segmented, Table, Typography, type TableProps } from 'antd'
import { AreaChartOutlined, TableOutlined, UnorderedListOutlined } from '@ant-design/icons'
import type Highcharts from 'highcharts'
import { useState, type ReactNode } from 'react'
import ResponsiveModal from '@/components/shared/ResponsiveModal'
import { ThemedHighcharts } from '@/components/shared/ThemedHighcharts'
import { useLanguage } from '@/providers/LanguageProvider'

type View = 'chart' | 'table'
type Column<T> = NonNullable<TableProps<T>['columns']>[number] & { dataIndex?: string | string[], render?: (value: unknown, row: T, index: number) => ReactNode }

const LIST_PAGE = 20

const cellOf = <T extends object>(column: Column<T>, row: T, index: number): ReactNode => {
    const path = column.dataIndex === undefined ? [] : ([] as string[]).concat(column.dataIndex)
    const value = path.reduce<unknown>((acc, key) => (acc as Record<string, unknown> | undefined)?.[key], row)
    const shown = column.render ? column.render(value, row, index) : value
    return shown === null || shown === undefined || shown === '' ? '-' : (shown as ReactNode)
}

/** Phones: the rows as a list. The first column is the heading, a second text column sits under it,
    and the rest are label and value pairs, two to a line. Sorted by the column the table sorts by first. */
const DetailsList = <T extends object>({ columns, rows, rowKey, emptyText, onRowClick }: { columns: Column<T>[], rows: T[], rowKey: ChartDetailsModalProps<T>['rowKey'], emptyText: string, onRowClick?: (row: T) => void }) => {
    const { t } = useLanguage()
    const [limit, setLimit] = useState(LIST_PAGE)
    if (!rows.length) return <Empty description={emptyText} />
    const sortColumn = columns.find((column) => column.defaultSortOrder && typeof column.sorter === 'function')
    const sorted = sortColumn
        ? [...rows].sort((left, right) => {
            const diff = (sortColumn.sorter as (a: T, b: T) => number)(left, right)
            return sortColumn.defaultSortOrder === 'descend' ? -diff : diff
        })
        : rows
    const [head, ...rest] = columns
    const sub = rest[0] && rest[0].align !== 'right' ? rest[0] : null
    const pairs = sub ? rest.slice(1) : rest
    const keyOf = (row: T, index: number) => String(typeof rowKey === 'function' ? rowKey(row) : (row[rowKey] as unknown) ?? index)
    return (
        <>
            <ul className="chart-details-list">
                {sorted.slice(0, limit).map((row, index) => {
                    const body = (
                        <>
                            <span className="chart-details-list-title">{cellOf(head, row, index)}</span>
                            {sub && <span className="chart-details-list-sub">{cellOf(sub, row, index)}</span>}
                            {pairs.length > 0 && (
                                <dl className="chart-details-list-pairs">
                                    {pairs.map((column, pairIndex) => (
                                        <div key={String(column.key ?? pairIndex)}>
                                            <dt>{column.title as ReactNode}</dt>
                                            <dd>{cellOf(column, row, index)}</dd>
                                        </div>
                                    ))}
                                </dl>
                            )}
                        </>
                    )
                    return (
                        <li key={keyOf(row, index)}>
                            {onRowClick
                                ? <button type="button" className="chart-details-list-item" onClick={() => onRowClick(row)}>{body}</button>
                                : <div className="chart-details-list-item">{body}</div>}
                        </li>
                    )
                })}
            </ul>
            {sorted.length > limit && (
                <Button block className="chart-details-list-more" onClick={() => setLimit((value) => value + LIST_PAGE)}>
                    {t('Show more')} ({sorted.length - limit})
                </Button>
            )}
        </>
    )
}

type ChartDetailsModalProps<T extends object> = {
    open: boolean
    onClose: () => void
    title: ReactNode
    /** One line under the title saying what the chart counts. */
    description?: ReactNode
    /** The card's chart options; the modal makes it taller. */
    chart: Highcharts.Options
    columns: TableProps<T>['columns']
    rows: T[]
    rowKey: keyof T | ((row: T) => string)
    emptyText: string
    onRowClick?: (row: T) => void
}

/** A wider look at a report chart, with the rows behind it one switch away. */
export const ChartDetailsModal = <T extends object>({ open, onClose, title, description, chart, columns, rows, rowKey, emptyText, onRowClick }: ChartDetailsModalProps<T>) => {
    const { t } = useLanguage()
    const [view, setView] = useState<View>('chart')
    const isPhone = !Grid.useBreakpoint().md

    return (
        <ResponsiveModal open={open} onClose={() => { onClose(); setView('chart') }} title={title} width={1040} centered className="chart-details-modal">
            <div className="chart-details-head">
                {description ? <Typography.Text type="secondary">{description}</Typography.Text> : <span />}
                <Segmented<View>
                    block={isPhone}
                    value={view}
                    onChange={setView}
                    options={[
                        { value: 'chart', label: t('Chart'), icon: <AreaChartOutlined /> },
                        { value: 'table', label: isPhone ? t('List') : t('Table'), icon: isPhone ? <UnorderedListOutlined /> : <TableOutlined /> },
                    ]}
                />
            </div>
            {view === 'chart' ? (
                rows.length ? <ThemedHighcharts options={{ ...chart, chart: { ...chart.chart, height: 420 } }} /> : <Empty description={emptyText} />
            ) : isPhone ? (
                <DetailsList<T> key={String(open)} columns={(columns || []) as Column<T>[]} rows={rows} rowKey={rowKey} emptyText={emptyText} onRowClick={onRowClick} />
            ) : (
                <Table<T>
                    size="middle"
                    rowKey={rowKey as TableProps<T>['rowKey']}
                    columns={columns}
                    dataSource={rows}
                    rowClassName={onRowClick ? () => 'is-clickable' : undefined}
                    onRow={onRowClick ? (row) => ({ onClick: () => onRowClick(row) }) : undefined}
                    pagination={rows.length > 10 ? { pageSize: 10, showSizeChanger: false, position: ['bottomCenter'] } : false}
                    locale={{ emptyText: <Empty description={emptyText} /> }}
                    scroll={{ x: 640 }}
                />
            )}
        </ResponsiveModal>
    )
}

export default ChartDetailsModal
