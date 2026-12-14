<script setup lang="ts">
import type { ColumnBaseModel } from '@/backend'
import CommonDetail, { type DetailCarouselItem } from '@/components/commons/CommonDetail.vue'
import PropertyItem from '@/components/commons/PropertyItem.vue'
import ZoomableImage from '@/components/commons/ZoomableImage.vue'
import { getColumnBaseImage } from '@/utils/component'
import { useRecordFormat } from '@/composables/useRecordFormat'
import { columnBasesApi } from '@/plugins/axios'
import { computed, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'

const { t } = useI18n({ useScope: 'global' })

const props = defineProps<{
  columnBase: ColumnBaseModel
}>()

const formatNumber = useRecordFormat('column-bases')

/**
 * The axial load varied during the test: `p_kn` is empty, and the maximum
 * compression and tension are in their own columns (#232).
 */
const hasVaryingAxialLoad = computed(
  () =>
    props.columnBase.p_kn == null &&
    (props.columnBase.p_kn_c != null || props.columnBase.p_kn_t != null)
)
const emit = defineEmits<{
  (e: 'close'): void
}>()

const carouselItems = ref<DetailCarouselItem[][]>([])

watch(
  () => props.columnBase,
  (columnBase) => {
    carouselItems.value = [
      [
        {
          count: columnBase.moment_rotation_count,
          promise: columnBasesApi.getColumnBasesMomentRotation(columnBase.id),
          title: t('detail.column_base.chart_moment_rotation'),
          xAxisName: t('detail.column_base.axis_base_rotation'),
          yAxisName: t('detail.column_base.axis_base_moment')
        }
      ],
      [
        {
          count: columnBase.force_drift_count,
          promise: columnBasesApi.getColumnBasesForceDrift(columnBase.id),
          title: t('detail.column_base.chart_force_drift'),
          xAxisName: t('detail.column_base.axis_drift_ratio'),
          yAxisName: t('detail.column_base.axis_lateral_force')
        }
      ]
    ]
  },
  {
    immediate: true
  }
)
</script>

<template>
  <common-detail
    database-id="column-bases"
    :record="columnBase"
    :reference="columnBase.reference"
    :link="columnBase.link"
    :carousel-items="carouselItems"
    @close="emit('close')"
  >
    <template #title>
      {{ columnBase.experimental_program }} - {{ columnBase.specimen_designation }}
    </template>
    <template #parameters>
      <property-item column="connection_type" :name="$t('detail.column_base.connection_type')">
        {{ columnBase.connection_type }}
      </property-item>
      <property-item
        column="lateral_loading_protocol"
        :name="$t('detail.column_base.loading_protocol')"
      >
        {{ columnBase.lateral_loading_protocol }}
      </property-item>
      <property-item
        column="lateral_loading_direction"
        :name="$t('detail.column_base.loading_direction')"
      >
        {{ columnBase.lateral_loading_direction }}
      </property-item>
      <template v-if="hasVaryingAxialLoad">
        <property-item
          v-if="columnBase.p_kn_c != null"
          column="p_kn_c"
          :name="$t('detail.column_base.axial_load_compression')"
          unit="kN"
        >
          {{ formatNumber(columnBase, 'p_kn_c') }}
        </property-item>
        <property-item
          v-if="columnBase.p_kn_t != null"
          column="p_kn_t"
          :name="$t('detail.column_base.axial_load_tension')"
          unit="kN"
        >
          {{ formatNumber(columnBase, 'p_kn_t') }}
        </property-item>
      </template>
      <property-item v-else column="p_kn" :name="$t('detail.column_base.axial_load')" unit="kN">
        {{ formatNumber(columnBase, 'p_kn') }}
      </property-item>
      <property-item column="column_section" :name="$t('detail.column_base.column_section')">
        {{ columnBase.column_section }}
      </property-item>
      <property-item
        column="t_p_bp_mm"
        :name="$t('detail.column_base.base_plate_thickness')"
        unit="mm"
      >
        {{ formatNumber(columnBase, 't_p_bp_mm') }}
      </property-item>
      <property-item column="ar_pattern" :name="$t('detail.column_base.anchor_rod_pattern')">
        {{ columnBase.ar_pattern }}
      </property-item>
      <property-item
        column="d_ar_mm"
        :name="$t('detail.column_base.anchor_rod_diameter')"
        unit="mm"
      >
        {{ formatNumber(columnBase, 'd_ar_mm') }}
      </property-item>
      <property-item column="footing_material" :name="$t('detail.column_base.footing_material')">
        {{ columnBase.footing_material }}
      </property-item>
      <div v-if="getColumnBaseImage(columnBase.connection_type)" class="cd-schematic my-4">
        <div class="cd-schematic-frame cd-schematic-frame-sm">
          <zoomable-image
            :src="getColumnBaseImage(columnBase.connection_type)"
            :alt="`${columnBase.connection_type} ${$t('detail.column_base.caption_schematic')}`"
          />
        </div>
        <div class="cd-schematic-cap">
          {{ columnBase.connection_type }} {{ $t('detail.column_base.caption_schematic') }}
        </div>
      </div>
    </template>
    <template #designation>
      <property-item column="steel_grade_col" :name="$t('detail.column_base.steel_column')">
        {{ columnBase.steel_grade_col }}
      </property-item>
      <property-item column="steel_grade_bp" :name="$t('detail.column_base.steel_base_plate')">
        {{ columnBase.steel_grade_bp }}
      </property-item>
      <property-item column="steel_grade_ar" :name="$t('detail.column_base.steel_anchor_rod')">
        {{ columnBase.steel_grade_ar }}
      </property-item>
      <property-item
        column="f_y_m_col_mpa"
        :name="$t('detail.column_base.measured_yield_stress_column')"
        unit="MPa"
      >
        {{ formatNumber(columnBase, 'f_y_m_col_mpa') }}
      </property-item>
    </template>
  </common-detail>
</template>
