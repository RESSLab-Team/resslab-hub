<script setup lang="ts">
import { ColumnBaseField, type ColumnBaseModel } from '@/backend'
import ChartCell from '@/components/commons/ChartCell.vue'
import DashboardShell from '@/components/commons/DashboardShell.vue'
import DatasetDoubleChart from '@/components/commons/charts/DatasetDoubleChart.vue'
import DatasetParallelChart from '@/components/commons/charts/DatasetParallelChart.vue'
import DatasetSingleChart from '@/components/commons/charts/DatasetSingleChart.vue'
import ColumnBaseDetail from '@/components/column_bases/ColumnBaseDetail.vue'
import ColumnBaseTable from '@/components/column_bases/ColumnBaseTable.vue'
import {
  COLUMN_BASE_KEY,
  COLUMN_BASE_SOURCE,
  fetchColumnBases
} from '@/components/column_bases/data'
import type { DoubleFields, ParallelField } from '@/composables/chart'
import { useDashboard } from '@/composables/dashboard'
import { useAutoFilters } from '@/composables/useAutoFilters'
import { useCountsStore } from '@/stores/counts'
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const { clickTableRow, closeDetail, item, query, search, searches, changeSearches } =
  useDashboard<ColumnBaseModel>(route, router, ColumnBaseField, {
    key: COLUMN_BASE_KEY,
    fetchAll: fetchColumnBases
  })

const countsStore = useCountsStore()
onMounted(() => countsStore.fetch())

const parallelFields: ParallelField<ColumnBaseField>[] = [
  { id: ColumnBaseField.PKn, name: 'P [kN]' },
  { id: ColumnBaseField.TPBpMm, name: 'tp [mm]' },
  { id: ColumnBaseField.DArMm, name: 'dAR [mm]' },
  { id: ColumnBaseField.FYMColMpa, name: 'Fy,m,Col [MPa]' },
  { id: ColumnBaseField.MYM, name: 'My,m [kN·m]' },
  { id: ColumnBaseField.MCM, name: 'Mc,m [kN·m]' },
  { id: ColumnBaseField.ThetaCBase, name: 'θc,base [rad]' }
]

const parallelFilterFields: string[] = [
  ColumnBaseField.Id,
  ...parallelFields.flatMap((f) =>
    typeof f.id === 'string'
      ? [f.id]
      : 'dividend' in f.id
        ? [`${f.id.dividend}/${f.id.divisor}`]
        : []
  )
]
const yearConnectionFields: DoubleFields<ColumnBaseField> = [
  ColumnBaseField.Date,
  ColumnBaseField.ConnectionType
]
const plateThicknessFields: DoubleFields<ColumnBaseField> = [
  ColumnBaseField.TPBpMm,
  ColumnBaseField.ColumnShape
]

// Filters are derived from the data dictionary + the loaded dataset, so a new
// column becomes filterable without touching this file, and fieldGroups.ts
// decides which category of the rail it shows up under.
const {
  filters,
  groups: filterGroups,
  loading: filtersLoading
} = useAutoFilters({
  database: 'column-bases',
  datasetKey: COLUMN_BASE_KEY,
  fetchAll: fetchColumnBases,
  i18nPrefix: 'column_base.'
})
</script>

<template>
  <dashboard-shell
    v-model:search="search"
    :eyebrow="$t('dashboards.common.eyebrow_components')"
    :title="$t('dashboards.column_base.title')"
    :count="countsStore.counts['column-bases']"
    :description="$t('dashboards.column_base.description')"
    database-id="column-bases"
    i18n-prefix="column_base."
    :filters="filters"
    :filter-groups="filterGroups"
    :filters-loading="filtersLoading"
    :searches="searches"
    :detail-open="!!item"
    @change:searches="changeSearches"
    @close:detail="closeDetail"
  >
    <template #table>
      <column-base-table
        v-model:search="search"
        v-model:searches="searches"
        :query="query"
        @click:row="clickTableRow"
      />
    </template>

    <template #charts>
      <div class="charts-strip charts-strip-2cols">
        <chart-cell
          :title="$t('dashboards.column_base.chart_tests_per_year_connection')"
          :hint="$t('dashboards.common.hint_click_legend_to_filter')"
          :field="yearConnectionFields"
          :searches="searches"
          @change:searches="changeSearches"
        >
          <dataset-double-chart
            :source="COLUMN_BASE_SOURCE"
            :fields="yearConnectionFields"
            type="line"
            @change:searches="changeSearches"
          />
        </chart-cell>
        <chart-cell
          :title="$t('dashboards.column_base.chart_plate_thickness_shape')"
          :hint="$t('dashboards.common.hint_stacked_histogram')"
          :field="plateThicknessFields"
          :searches="searches"
          @change:searches="changeSearches"
        >
          <dataset-double-chart
            :source="COLUMN_BASE_SOURCE"
            :fields="plateThicknessFields"
            @change:searches="changeSearches"
          />
        </chart-cell>
      </div>

      <div class="charts-strip">
        <chart-cell
          quiet
          :title="$t('dashboards.column_base.chart_loading_protocol')"
          :hint="$t('dashboards.common.hint_click_to_filter')"
          :field="ColumnBaseField.LateralLoadingProtocol"
          :searches="searches"
          @change:searches="changeSearches"
        >
          <dataset-single-chart
            :source="COLUMN_BASE_SOURCE"
            :field="ColumnBaseField.LateralLoadingProtocol"
            :show-reset="false"
            flat
            @change:searches="changeSearches"
          />
        </chart-cell>
        <chart-cell
          quiet
          :title="$t('dashboards.column_base.chart_footing_material')"
          :hint="$t('dashboards.common.hint_click_to_filter')"
          :field="ColumnBaseField.FootingMaterial"
          :searches="searches"
          @change:searches="changeSearches"
        >
          <dataset-single-chart
            :source="COLUMN_BASE_SOURCE"
            :field="ColumnBaseField.FootingMaterial"
            :show-reset="false"
            flat
            @change:searches="changeSearches"
          />
        </chart-cell>
        <chart-cell
          quiet
          :title="$t('dashboards.column_base.chart_region')"
          :hint="$t('dashboards.common.hint_click_to_filter')"
          :field="ColumnBaseField.Region"
          :searches="searches"
          @change:searches="changeSearches"
        >
          <dataset-single-chart
            :source="COLUMN_BASE_SOURCE"
            :field="ColumnBaseField.Region"
            :show-reset="false"
            flat
            @change:searches="changeSearches"
          />
        </chart-cell>
      </div>

      <div class="charts-strip charts-strip-1col">
        <chart-cell
          :title="$t('commons.parallel_view_title')"
          :hint="$t('commons.parallel_view_hint')"
          :field="parallelFilterFields"
          :searches="searches"
          @change:searches="changeSearches"
        >
          <dataset-parallel-chart
            :source="COLUMN_BASE_SOURCE"
            :fields="parallelFields"
            @change:searches="changeSearches"
          />
        </chart-cell>
      </div>
    </template>

    <template #detail>
      <column-base-detail v-if="item" :column-base="item" @close="closeDetail" />
    </template>
  </dashboard-shell>
</template>
