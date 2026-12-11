<script setup lang="ts">
import { ColumnBaseField, type ColumnBaseModel } from '@/backend'
import SimpleTable from '@/components/commons/SimpleTable.vue'
import { COLUMN_BASE_KEY, fetchColumnBases } from '@/components/column_bases/data'
import { tableProps, useTable, type Column, type TableEmits } from '@/composables/table'
import { useDataset } from '@/composables/useDataset'
import { columnBasesApi } from '@/plugins/axios'
import { useNotificationStore } from '@/stores/notification'
import { toRef } from 'vue'

const columns: Column[] = [
  {
    value: ColumnBaseField.ExperimentalProgram,
    titleKey: 'table.column_base.columns.experimentalProgram',
    type: 'text'
  },
  {
    value: ColumnBaseField.SpecimenDesignation,
    titleKey: 'table.column_base.columns.specimenDesignation',
    type: 'text',
    cellVariant: 'strong'
  },
  {
    value: ColumnBaseField.ConnectionType,
    categoryColor: true,
    titleKey: 'table.column_base.columns.connectionType',
    type: 'text'
  },
  {
    value: ColumnBaseField.ColumnSection,
    titleKey: 'table.column_base.columns.columnSection',
    type: 'text',
    cellVariant: 'mono'
  },
  {
    value: ColumnBaseField.LateralLoadingProtocol,
    titleKey: 'table.column_base.columns.loadingProtocol',
    type: 'text'
  },
  {
    value: ColumnBaseField.PKn,
    titleKey: 'table.column_base.columns.axialLoad',
    type: 'number'
  },
  {
    value: ColumnBaseField.TPBpMm,
    titleKey: 'table.column_base.columns.basePlateThickness',
    type: 'number'
  },
  {
    value: ColumnBaseField.TotalNumAr,
    titleKey: 'table.column_base.columns.anchorRods',
    type: 'number'
  },
  {
    value: ColumnBaseField.FootingMaterial,
    categoryColor: true,
    titleKey: 'table.column_base.columns.footingMaterial',
    type: 'text'
  }
]

const props = defineProps(tableProps)
const emit = defineEmits<TableEmits<ColumnBaseModel>>()

const notificationStore = useNotificationStore()
const { getTotal, getPage, countRowsSync, pageSync, colorFor } = useDataset<ColumnBaseModel>(
  COLUMN_BASE_KEY,
  fetchColumnBases
)
const {
  clickRow,
  downloadFiles,
  items,
  liveCount,
  liveItems,
  loading,
  options,
  searches,
  totalCount,
  totalFilteredCount
} = useTable<ColumnBaseModel>(
  emit,
  'column-bases',
  toRef(props, 'query'),
  toRef(props, 'search'),
  toRef(props, 'searches'),
  [
    {
      name: 'moment-rotation',
      countKey: 'moment_rotation_count',
      getCsv: (id) => columnBasesApi.getColumnBasesMomentRotationCsv(id)
    },
    {
      name: 'force-drift',
      countKey: 'force_drift_count',
      getCsv: (id) => columnBasesApi.getColumnBasesForceDriftCsv(id)
    }
  ],
  getTotal,
  getPage,
  (ids) => columnBasesApi.getColumnBasesCsv(ids),
  (message) => notificationStore.notify(message),
  { countRowsSync, pageSync } // live crossfilter rows during a drag (see useTable)
)
</script>

<template>
  <simple-table
    v-model:options="options"
    v-model:searches="searches"
    :color-for="colorFor"
    database-id="column-bases"
    :columns="columns"
    :live-count="liveCount"
    :live-items="liveItems"
    :items="items"
    instant
    :loading="loading"
    prefix="column_base."
    :query="query"
    :total-count="totalCount"
    :total-filtered-count="totalFilteredCount"
    @click:row="clickRow"
    @download="downloadFiles"
  >
  </simple-table>
</template>
