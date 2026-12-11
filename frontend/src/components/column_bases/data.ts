/**
 * Column base connections dataset source for the in-browser query layer
 * (`useDataset`): the full table, fetched once through the paginated list
 * endpoint (#232).
 */
import { ColumnBaseField, type ColumnBaseModel, ColumnBaseNumberField } from '@/backend'
import type { DatasetSource } from '@/composables/chart'
import { columnBasesApi } from '@/plugins/axios'
import { fetchAllPages } from '@/utils/backend'

export const COLUMN_BASE_KEY = 'column-bases'

export const fetchColumnBases = (): Promise<ColumnBaseModel[]> =>
  fetchAllPages((page, size) =>
    columnBasesApi.getColumnBases(undefined, undefined, undefined, page, size)
  )

/** What the dashboard charts (`commons/charts/Dataset*Chart.vue`) read this dataset with. */
export const COLUMN_BASE_SOURCE: DatasetSource<ColumnBaseField> = {
  key: COLUMN_BASE_KEY,
  fetchAll: fetchColumnBases,
  labelPrefix: 'column_base.',
  idField: ColumnBaseField.Id,
  numberFields: ColumnBaseNumberField
}
