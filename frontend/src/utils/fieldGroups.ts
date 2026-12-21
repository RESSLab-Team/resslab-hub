/**
 * The scientific category of every database variable.
 *
 * The categories are the ones the RESSLab researchers defined on
 * RESSLab-Team/resslab-hub#245, and their home is the `group` column of each
 * `*_data_dictionary.csv`. {@link groupFor} reads that column whenever the
 * dictionary carries it; the rules below mirror it so the grouping works before
 * the data repo change lands and for any column the dictionary has not reached.
 *
 * They drive the collapsible sections of the filter rail, the contribution
 * editor, the curation review panel and the specimen drawer, which would
 * otherwise each render one flat list of up to 153 fields.
 *
 * Rule order is group order in the UI, and the first match wins. Patterns are
 * used where the naming already carries the category (`uvc_`, `pid_`,
 * `chemical_composition_`, `_100fit`), so a column added to a dictionary lands
 * in the right group with no edit here.
 */
import type { DictColumn } from '@/stores/dictionary'
import type { DatabaseId } from '@/utils/navigation'

export type FieldGroupId =
  | 'experimental_program_details' // Experimental program details
  | 'connection_detailing' // Connection detailing
  | 'beam_section_properties' // Beam section properties
  | 'beam_material_properties' // Beam material properties
  | 'specimen_dimensions' // Specimen dimensions
  | 'column_section_properties' // Column section properties
  | 'column_material_properties' // Column material properties
  | 'weld_details' // Weld details
  | 'concrete_slab_properties' // Concrete slab properties
  | 'panel_zone_geometric_properties' // Panel zone geometric properties
  | 'panel_zone_resistance' // Panel zone resistance
  | 'panel_zone_demand' // Panel zone demand
  | 'panel_zone_demand_to_resistance_ratio' // Panel zone demand-to-resistance ratio
  | 'panel_zone_shear_distortion' // Panel zone shear distortion
  | 'section_properties' // Section properties
  | 'slenderness_and_section_classification' // Slenderness and section classification
  | 'material_properties' // Material properties
  | 'loading_details' // Loading details
  | 'axial_resistance' // Axial resistance
  | 'measured_response' // Measured response
  | 'specimen_details' // Specimen details
  | 'brace_member_geometric_properties' // Brace member geometric properties
  | 'gusset_plate_dimensions' // Gusset plate dimensions
  | 'gusset_plate_material_properties' // Gusset plate material properties
  | 'measured_and_theoretical_resistance' // Measured and theoretical resistance
  | 'steel_profile' // Steel profile
  | 'backbone_parameters_100_percent_fit' // Backbone parameters (100% fit)
  | 'backbone_parameters_80_percent_fit' // Backbone parameters (80% fit)
  | 'link_details' // Link details
  | 'connection_and_weld_details' // Connection and weld details
  | 'stiffener_details' // Stiffener details
  | 'geometric_properties' // Geometric properties
  | 'test_equipment_details' // Test equipment details
  | 'elongation_and_reduction_of_area' // Elongation and reduction of area
  | 'chemical_composition' // Chemical composition
  | 'cyclic_material_model_parameters' // Cyclic material model parameters
  | 'measured_quantities_at_fracture' // Measured quantities at fracture
  | 'fracture_model_parameters' // Fracture model parameters
  | 'fabrication_details' // Fabrication details (built-up residual stresses)
  | 'measured_residual_stresses' // Measured residual stresses
  | 'plot_properties' // Plot properties
  | 'base_plate_geometric_properties' // Base plate geometric properties
  | 'base_plate_material_properties' // Base plate material properties
  | 'anchor_rod_geometric_properties' // Anchor rod geometric properties
  | 'anchor_rod_material_properties' // Anchor rod material properties
  | 'concrete_footing_geometric_properties' // Concrete footing geometric properties
  | 'concrete_footing_material_properties' // Concrete footing material properties
  | 'grout_layer_properties' // Grout layer properties
  | 'nut_and_washer_properties' // Nut and washer properties
  /** Nothing claimed it. Asserted empty by fieldGroups.spec.ts. */
  | 'other'

/** First match wins, so the order of the rules is the order of the groups. */
export interface FieldGroupRule {
  id: FieldGroupId
  /** Column names (as spelled in the dictionary) or patterns tested against them. */
  match: (string | RegExp)[]
}

/** Where a column ends up when no rule claims it. Audited in dev, never expected. */
export const FALLBACK_GROUP: FieldGroupId = 'other'

/**
 * Bare element symbols are listed per database rather than shared, because they
 * collide with real structural variables elsewhere: `b` is boron in a coupon but
 * the section width in residual stresses, `h` is hydrogen or the section height,
 * and `p` is phosphorus or the applied axial load in the columns database.
 */
export const FIELD_GROUPS: Record<DatabaseId, FieldGroupRule[]> = {
  connections: [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'experimental_program',
        'date',
        'specimen_designation',
        'comments',
        'loading_protocol',
        'reference',
        'link',
        'latitude',
        'longitude',
        'data_curation_status'
      ]
    },
    {
      id: 'connection_detailing',
      match: ['northridge', 'specimen_type', 'slab', 'connection_type', 't_pl', 's_h', 'd_h']
    },
    {
      id: 'beam_section_properties',
      match: [
        'rbs_cut',
        'section_b',
        'd_b',
        'd_bg',
        't_bw',
        'b_bf',
        't_bf',
        'r_b',
        'a_b',
        'i_xb',
        'z_xb',
        'z_xb_bfp',
        'r_yb',
        'b_bf_rbs',
        'd_gb_rbs',
        'a_b_rbs',
        'i_xb_rbs',
        'z_xb_rbs',
        'd_bm',
        'd_bgm',
        't_bwm',
        'b_bfm',
        't_bfm',
        'z_xbm'
      ]
    },
    {
      id: 'beam_material_properties',
      match: ['steel_b', 'f_yb', 'f_ybw', 'f_ybf', 'f_yb_mill', 'f_yb_avg']
    },
    { id: 'specimen_dimensions', match: ['l_b', 'l_fc', 'l_o', 'lo_db', 'h_c'] },
    {
      id: 'column_section_properties',
      match: [
        'section_c',
        'd_c',
        't_cw',
        'b_cf',
        'c_c',
        't_cf',
        'r_c',
        'a_c',
        'i_xc',
        'd_cm',
        't_wcm',
        'c_cm',
        'b_fcm',
        't_fcm'
      ]
    },
    {
      id: 'column_material_properties',
      match: ['steel_c', 'f_yc', 'f_ydp', 'f_ycw', 'f_ycf', 'f_yc_mill', 'f_yc_avg']
    },
    {
      id: 'weld_details',
      match: [
        'backing_bar',
        'electrode',
        'd_electrode',
        'cvn_0f',
        'cvn_minus20f',
        'cvn_70f',
        'access_hole_geometry'
      ]
    },
    {
      id: 'concrete_slab_properties',
      match: [
        'w',
        'w_l',
        'w_r',
        'h_t',
        'a_s',
        'f_sk',
        'f_sm',
        'h_co',
        'slab_con_type',
        'f_ck',
        'f_cm',
        'cur_days',
        'f_c_compr_calc',
        'd',
        'h_sc',
        'n_studs',
        'n_diss',
        'n_r',
        'f_u_sc',
        'h_p',
        'b_o',
        'deck_ribs_orientation'
      ]
    },
    {
      id: 'panel_zone_geometric_properties',
      match: [
        'section_shape_c',
        'd_pz',
        'tw_pz',
        'bf_pz',
        'tf_pz',
        'dz',
        'zw',
        'dz_plug',
        'wz_plug',
        'wd',
        'n_dp',
        't_dp',
        't_dp_tot',
        't_p',
        't_cp',
        'd_cp',
        'db_plus',
        'db_minus',
        'a_vc'
      ]
    },
    {
      id: 'panel_zone_resistance',
      match: [
        'fy_pz_m',
        'p_cm',
        'n_pm',
        'v_pz_el_m_europe',
        'r_n_el_m_aisc',
        'r_n_pl_m_aisc',
        'v_pz_m_aij',
        'fy_pz_n',
        'p_cn',
        'n_pn',
        'v_pz_el_n_europe',
        'r_n_el_n_aisc',
        'r_n_pl_n_aisc',
        'v_pz_n_aij'
      ]
    },
    {
      id: 'panel_zone_demand',
      match: [
        'm_cf_minus_n',
        'm_cf_plus_n',
        'm_cf_minus_m',
        'm_cf_plus_m',
        'v_bf_plus_n',
        'v_bf_minus_n',
        'v_col_n'
      ]
    },
    {
      id: 'panel_zone_demand_to_resistance_ratio',
      match: [
        'r_u_n',
        'r_u_m',
        'ru_rn_el_n',
        'ru_rn_pl_n',
        'aisc_pz_violation_n',
        'ru_rn_el_m',
        'ru_rn_pl_m',
        'aisc_pz_violation_m'
      ]
    },
    { id: 'panel_zone_shear_distortion', match: ['g_max', 'g_y', 'g_max_g_y'] }
  ],
  columns: [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'experimental_program',
        'date',
        'specimen_designation',
        'comments',
        'reference',
        'link',
        'latitude',
        'longitude',
        'data_curation_status'
      ]
    },
    {
      id: 'section_properties',
      match: [
        'section_c',
        'd_c',
        'k_c',
        'k1_c',
        'h_c',
        't_cw',
        'b_cf',
        't_cf',
        'a_cm',
        'a_cn',
        'i_xb',
        'i_xc',
        's_xc',
        's_yc',
        'z_xc',
        'z_yc',
        'j_c',
        'c_wc',
        'r_yc',
        'r_xc'
      ]
    },
    {
      id: 'slenderness_and_section_classification',
      match: [
        'h_over_t_cw',
        'b_f_over_t_cf',
        'l_b_over_r_yc',
        'k_xc',
        'k_yc',
        'lambda_xc',
        'lambda_yc',
        'lambda_ltb',
        'f_class_us',
        'w_class_us',
        'cs_class_us',
        'f_class_eu',
        'w_class_eu',
        'cs_class_eu'
      ]
    },
    { id: 'specimen_dimensions', match: ['l_c', 'l_sc', 'l_bc', 't_top_plate', 't_bottom_plate'] },
    {
      id: 'material_properties',
      match: [
        'steel_c',
        'r_y',
        'r_t',
        'f_ymf',
        'f_ymw',
        'f_umf',
        'f_umw',
        'f_yn',
        'f_un',
        'e_nc',
        'e_mc',
        'g_nc',
        'g_mc'
      ]
    },
    {
      id: 'loading_details',
      match: [
        'boundary_condition',
        'lateral_lp',
        'direction_lp',
        'axis_of_bending',
        'axial_lp',
        'p_g',
        'p_g_over_p_ym',
        'p_g_over_p_yn',
        'p_t_over_p_ym',
        'p_c_over_p_ym',
        'p_c_over_p_yn',
        'p',
        'test_procedure',
        'cfe'
      ]
    },
    { id: 'axial_resistance', match: ['p_ym', 'p_yn', 'p_ye', 'p_t', 'p_c'] },
    {
      id: 'measured_response',
      match: [
        'k_test',
        'k_flexure_th',
        'k_shear_th',
        'k_theory',
        'th_y',
        'th_lb',
        'th_80',
        'th_50',
        'th_20',
        'th_1l',
        'th_2l',
        'th_3l',
        'th_4l',
        'th_6l',
        'd_80',
        'd_50',
        'd_20'
      ]
    }
  ],
  braces: [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'investigator',
        'specimen_id',
        'date',
        'reference',
        'link',
        'latitude',
        'longitude',
        'data_curation_status'
      ]
    },
    {
      id: 'section_properties',
      match: [
        'cross_section_shape',
        'cross_section_size',
        'area',
        'd_br',
        'b_br',
        't_br',
        'w_br',
        'i_x',
        'i_y',
        'r_x',
        'r_y',
        'z_x',
        'z_y',
        'j'
      ]
    },
    {
      id: 'specimen_details',
      match: ['configuration', 'brace_angle', 'l_b', 'l_b_clear', 'boundary_condition']
    },
    { id: 'material_properties', match: ['steel', 'e', 'f_yn', 'fy_m', 'f_um'] },
    {
      id: 'brace_member_geometric_properties',
      match: ['l_c', 'l_c_theory', 'k_assumed', 'kl_r', 'kl_r_theory']
    },
    {
      id: 'gusset_plate_dimensions',
      match: [
        'l_1t',
        'l_2t',
        'l_3t',
        'l_4t',
        'l_5t',
        'l_6t',
        'l_7t',
        'l_8t',
        't_t',
        'l_1b',
        'l_2b',
        'l_3b',
        'l_4b',
        'l_5b',
        'l_6b',
        'l_7b',
        'l_8b',
        't_b'
      ]
    },
    {
      id: 'gusset_plate_material_properties',
      match: ['steel_gp', 'f_yn_gp', 'f_ym_gp', 'f_um_gp']
    },
    {
      id: 'connection_detailing',
      match: [
        'weld_type',
        'l_weld',
        't_weld',
        'stick_space',
        'nub_bolts',
        'bolt_size',
        'bolt_mat',
        'reinforcement_pl'
      ]
    },
    { id: 'loading_details', match: ['loading_protocol'] },
    { id: 'measured_and_theoretical_resistance', match: ['p_t', 'p_t_theory', 'p_c'] }
  ],
  hss: [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'date',
        'investigator',
        'reference',
        'url',
        'latitude',
        'longitude',
        'data_curation_status'
      ]
    },
    {
      id: 'specimen_details',
      match: ['test_configuration', 'test_type', 'forming_process', 'seams']
    },
    {
      id: 'loading_details',
      match: [
        'loading_protocol',
        'stiffness_coefficient',
        'axial_load_ratio',
        'axial_load_sequence',
        'loading_angle'
      ]
    },
    { id: 'steel_profile', match: ['tube_section'] },
    {
      id: 'section_properties',
      match: [
        'width__mm',
        'depth__mm',
        'flange_thickness__mm',
        'web_thickness__mm',
        'area__mm2',
        'moment_of_inertia__mm4',
        'radius__mm',
        'depth_over_t',
        'plastic_section_modulus__mm3',
        'length__mm',
        'lambda_s',
        'lambda_c'
      ]
    },
    {
      id: 'material_properties',
      match: ['steel_type', 'fy_nominal__n_mm2', 'fy_measured__n_mm2', 'f_ultimate__n_mm2']
    },
    {
      id: 'measured_response',
      match: ['mp_measured__knmm', 'ke_measured__knmm_rad', 'flexural_buckling']
    },
    { id: 'backbone_parameters_100_percent_fit', match: [/_100fit(__.+)?$/] },
    { id: 'backbone_parameters_80_percent_fit', match: [/_80fit(__.+)?$/] }
  ],
  ebf: [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'investigator',
        'year',
        'spec_id',
        'region',
        'reference',
        'url',
        'latitude',
        'longitude',
        'data_curation_status'
      ]
    },
    { id: 'steel_profile', match: ['profile', 'sec_type'] },
    { id: 'material_properties', match: [/_(flg|web)$/, 'sg_flg_link', 'sg_web_link'] },
    {
      id: 'section_properties',
      match: [
        'h_n',
        'tw_n',
        'bf_n',
        'tf_n',
        'tf_add_n',
        'r_n',
        'h_m',
        'tw_m',
        'bf_m',
        'tf_m',
        'tf_add_m',
        'hw_n',
        'hw_m',
        'a_fil_n',
        'af_n',
        'aw_n',
        'a_n',
        'af_m',
        'aw_m',
        'a_m',
        'zp_fil_n',
        'zp_n',
        'zp_no_fil_n',
        'zp_fil_m',
        'zp_m',
        'zp_no_fil_m'
      ]
    },
    {
      id: 'link_details',
      match: ['link_loc', 'l_confi', 'e', 'ov_aisc', 'ov_ec8', 'class_aisc', 'class_ec8']
    },
    {
      id: 'connection_and_weld_details',
      match: [
        'l_con_typ',
        'l_st',
        'h_st',
        'l_con_confi',
        'l_con_wld',
        'l_endp_wld',
        'l_bu_wld',
        'a_b_b',
        't_e_s',
        't_b_s',
        'd_b_s',
        'd_b_pnl_1',
        'd_b_pnl_2',
        'b_s_no'
      ]
    },
    { id: 'stiffener_details', match: [/^l_s_/, 't_s'] },
    { id: 'loading_details', match: ['l_p_typ', 'n_d_n_pl_ten', 'n_d_n_pl_comp'] },
    { id: 'measured_response', match: ['fail_mode'] }
  ],
  // Column bases (#232): the SI columns keep their unit as a suffix (`_mm`,
  // `_mpa`), and the part they belong to sits just before it (`_col`, `_bp`
  // for the base plate, `_ar` for the anchor rods, `_cf` for the footing).
  'column-bases': [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'experimental_program',
        'date',
        'specimen_designation',
        'region',
        'connection_type',
        'reference',
        'link',
        'latitude',
        'longitude',
        'data_curation_status'
      ]
    },
    {
      id: 'loading_details',
      match: ['p_kn', 'p_kn_c', 'p_kn_t', 'lateral_loading_direction', 'lateral_loading_protocol']
    },
    {
      id: 'column_section_properties',
      match: ['column_section', 'column_shape', 'measured_geo_col', /_col_mm\d?$/]
    },
    { id: 'column_material_properties', match: ['steel_grade_col', 'notes_col_mat', /_col_mpa$/] },
    { id: 'base_plate_geometric_properties', match: [/_bp_mm$/] },
    {
      id: 'base_plate_material_properties',
      match: ['steel_grade_bp', 'notes_bp_mat', 'additional_notes_bp', /_bp_mpa$/]
    },
    {
      id: 'anchor_rod_geometric_properties',
      match: [
        'total_num_ar',
        'num_outer_row_ar',
        'ar_pattern',
        'embedment_type',
        'l_ar_full_mm',
        'notes_ar_geo',
        /_ar_mm2?$/
      ]
    },
    {
      id: 'anchor_rod_material_properties',
      match: ['steel_grade_ar', 'notes_ar_mat', 'additional_notes_ar', /_ar_mpa$/]
    },
    { id: 'concrete_footing_geometric_properties', match: ['notes_cf_geo', /_cf_mm$/, /^a_2_/] },
    {
      id: 'concrete_footing_material_properties',
      match: ['footing_material', 'notes_cf_mat', 'steel_reinforcement_detail', /_cf_mpa$/]
    },
    { id: 'grout_layer_properties', match: [/grout/] },
    { id: 'nut_and_washer_properties', match: [/nut/, /^[dhw]_w_/, /^notes_washer_/] },
    { id: 'weld_details', match: [/^weld_/, /^alpha_/, /^[fsz]_(fla|web|hss)/, /^notes_weld_/] },
    {
      id: 'measured_response',
      match: [
        'initial_lateral_loading_direction',
        'm_ori',
        'theta_ori_base',
        'beta_m',
        'm_y_m',
        'theta_y_base',
        'm_c_m',
        'theta_c_base',
        'm_f',
        'theta_f_base',
        'theta_base_max',
        'notes_extracted_parameters'
      ]
    }
  ],
  cyclic: [
    {
      id: 'experimental_program_details',
      match: [
        'experimental_program',
        'id',
        'date',
        'investigator',
        'location',
        'reference',
        'link',
        'latitude',
        'longitude',
        'citekey',
        'data_curation_status'
      ]
    },
    {
      id: 'specimen_details',
      match: ['profile_type', 'profile', 'source', 'thickness', 'grade', 'spec', 'lp', 'size']
    },
    {
      id: 'geometric_properties',
      match: [
        'gage_length__mm_',
        'avg_reduced_dia__mm_',
        'avg_fractured_dia_top__mm_',
        'avg_fractured_dia_bot__mm_'
      ]
    },
    {
      id: 'material_properties',
      match: [
        'fy_n__mpa_',
        'fu_n__mpa_',
        't_a__deg_c_',
        'yield_stress__mpa_',
        'elastic_modulus__mpa_',
        'fracture_strain'
      ]
    },
    { id: 'test_equipment_details', match: [/^pid_/, 'machine'] },
    {
      id: 'chemical_composition',
      match: [
        'c',
        'si',
        'mn',
        'p',
        's',
        'n',
        'cu',
        'mo',
        'ni',
        'cr',
        'v',
        'nb',
        'ti',
        'al',
        'b',
        'zr',
        'sn',
        'ca',
        'h',
        'fe'
      ]
    },
    { id: 'cyclic_material_model_parameters', match: [/^uvc_/] }
  ],
  tensile: [
    {
      id: 'experimental_program_details',
      match: [
        'experimental_program',
        'id',
        'date',
        'year',
        'investigator',
        'location',
        'file_path',
        'reference',
        'link',
        'latitude',
        'longitude',
        'publication_key',
        'datacol_version',
        'data_curation_status'
      ]
    },
    {
      id: 'specimen_details',
      match: ['standard', 'specimen_type', 'profile_type', 'profile', 'specimen_source']
    },
    {
      id: 'material_properties',
      match: [
        'steel_grade',
        'fy_n__mpa_',
        'fu_n__mpa_',
        't_a__deg_c_',
        'yield_stress_02__mpa_',
        'yield_strain_02',
        'bin_discont_yield',
        'yield_stress_uyp__mpa_',
        'yield_stress_lyp__mpa_',
        'yield_point_elongation',
        'tensile_strength__mpa_',
        'elastic_modulus__mpa_'
      ]
    },
    {
      id: 'geometric_properties',
      match: [
        'avg_init_reduced_width__mm_',
        'avg_init_reduced_thickness__mm_',
        'avg_init_marked_gauge_length__mm_',
        'eff_fractured_width__mm_',
        'eff_fractured_thickness__mm_',
        'avg_fractured_marked_gauge_length__mm_'
      ]
    },
    { id: 'test_equipment_details', match: [/^pid_/, 'machine'] },
    {
      id: 'elongation_and_reduction_of_area',
      match: [
        'uniform_elongation',
        'elongation_at_fracture',
        'elongation_after_fracture',
        'reduction_of_area'
      ]
    },
    {
      id: 'chemical_composition',
      match: [
        'c',
        'si',
        'mn',
        'p',
        's',
        'n',
        'cu',
        'mo',
        'ni',
        'cr',
        'v',
        'nb',
        'ti',
        'al',
        'b',
        'zr',
        'sn',
        'ca',
        'h',
        'fe'
      ]
    }
  ],
  'ductile-fracture': [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'specimen_designation',
        'experimental_program',
        'date',
        'temperature',
        'reference',
        'link',
        'latitude',
        'longitude',
        'has_sem',
        'data_curation_status'
      ]
    },
    {
      id: 'specimen_details',
      match: [
        'specimen_type',
        'piece',
        'location_coupon',
        'section_type',
        'section_profile',
        'crack_opening_direction',
        'plate_thickness'
      ]
    },
    { id: 'loading_details', match: ['loading', 'loading_protocol'] },
    {
      id: 'material_properties',
      match: [
        'steel_type',
        'coupon_direction',
        'f_yn',
        'f_un',
        'fy_m',
        'fu_m',
        'elongation_fr',
        'young_mod',
        'nu'
      ]
    },
    { id: 'chemical_composition', match: [/^chemical_composition_/] },
    {
      id: 'geometric_properties',
      match: [
        'gauge_length',
        'nom_notch_radius',
        'nom_whole_diameter_cnt',
        'nom_notch_diameter_cnt',
        'nom_notch_width',
        'nom_width_gp',
        'nom_whole_thickness_gp',
        'nom_notch_thickness_gp',
        'meas_whole_diameter_cnt',
        'meas_notch_diameter_cnt',
        'meas_notch_width',
        'meas_width_gp',
        'meas_whole_thickness_gp',
        'meas_notch_thickness_gp'
      ]
    },
    {
      id: 'measured_quantities_at_fracture',
      match: [
        'disp_fract',
        'exc_at_fract',
        'step_fract',
        'fract_loc',
        'triax_at_fr',
        'triax_avg_till_fr',
        'lode_at_fr',
        'lode_avg_till_fr',
        'peeq_at_fr'
      ]
    },
    { id: 'fracture_model_parameters', match: [/^(cvgm|swdfm|kk)_/, 'l_star'] }
  ],
  residuals: [
    {
      id: 'experimental_program_details',
      match: [
        'id',
        'experimental_program',
        'date',
        'spec_var',
        'region',
        'reference',
        'link',
        'latitude',
        'longitude',
        'data_curation_status'
      ]
    },
    { id: 'steel_profile', match: ['profile_type', 'profile'] },
    {
      id: 'material_properties',
      match: ['steel', 'fy_n', 'fy_e', 'fy_mf', 'fy_mw', 'steel_web', 'fy_nw', 'fy_ew']
    },
    { id: 'section_properties', match: ['h', 'b', 'tw', 'tf', 'r', 'a', 'b2', 'tf2', 'sym'] },
    // The welding and plate cutting of the built-up sections (#228).
    {
      id: 'fabrication_details',
      match: [
        'plt_cut_f',
        'plt_cut_w',
        'weld_type',
        'fillet_size',
        'weld_cur',
        'weld_vol',
        'weld_vel',
        'preheat_c',
        'interpass_c',
        'holding_c',
        'holding_t',
        'n_weld_pass',
        'heat_inp'
      ]
    },
    {
      id: 'measured_residual_stresses',
      match: ['sigma_0_f', 'sigma_0_w', 'flange_nr_data', 'mea_met', 'webdata', 'sigma_0_b_f']
    },
    { id: 'plot_properties', match: ['plot_sf'] }
  ]
}

const KNOWN_GROUPS = new Set<string>(
  Object.values(FIELD_GROUPS).flatMap((rules) => rules.map((rule) => rule.id))
)

// One name -> group lookup per database, built on first use. The resolver runs once
// per column per render across four surfaces, so the regex sweep is worth caching.
const resolved = new Map<DatabaseId, Map<string, FieldGroupId>>()

function matches(name: string, pattern: string | RegExp): boolean {
  return typeof pattern === 'string' ? pattern.toLowerCase() === name : pattern.test(name)
}

function resolve(database: DatabaseId, name: string): FieldGroupId {
  let cache = resolved.get(database)
  if (!cache) {
    cache = new Map()
    resolved.set(database, cache)
  }
  const cached = cache.get(name)
  if (cached) return cached
  const rule = FIELD_GROUPS[database]?.find((entry) =>
    entry.match.some((pattern) => matches(name, pattern))
  )
  const id = rule?.id ?? FALLBACK_GROUP
  cache.set(name, id)
  return id
}

/** `Backbone parameters (100% fit)` -> `backbone_parameters_100_percent_fit`. */
function toId(label: string): string {
  return label
    .toLowerCase()
    .replace(/%/g, ' percent ')
    .replace(/-/g, ' ')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
}

/**
 * The category of one column.
 *
 * The `group` the data dictionary carries wins, which is what makes the data repo
 * the source of truth. A group the frontend has no label for falls through to the
 * rules rather than rendering an unnamed section.
 */
export function groupFor(database: DatabaseId, column: DictColumn): FieldGroupId {
  const declared = column.group?.trim()
  if (declared) {
    const id = toId(declared)
    if (KNOWN_GROUPS.has(id)) return id as FieldGroupId
  }
  return resolve(database, column.name.trim().toLowerCase())
}

/** The groups of a database, in rule order, with the catch-all last. */
export function groupOrder(database: DatabaseId): FieldGroupId[] {
  return [...(FIELD_GROUPS[database]?.map((rule) => rule.id) ?? []), FALLBACK_GROUP]
}

/**
 * Split any dictionary-backed list into ordered groups. Empty groups are dropped,
 * so a database whose rows never fill a group simply does not show it.
 */
export function groupBy<T>(
  database: DatabaseId,
  items: T[],
  columnOf: (item: T) => DictColumn
): { id: FieldGroupId; items: T[] }[] {
  const buckets = new Map<FieldGroupId, T[]>()
  items.forEach((item) => {
    const id = groupFor(database, columnOf(item))
    const bucket = buckets.get(id)
    if (bucket) bucket.push(item)
    else buckets.set(id, [item])
  })
  return groupOrder(database)
    .filter((id) => buckets.has(id))
    .map((id) => ({ id, items: buckets.get(id)! }))
}
