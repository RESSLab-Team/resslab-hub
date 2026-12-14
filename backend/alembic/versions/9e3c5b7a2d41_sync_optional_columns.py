"""sync the optional and mandatory columns with the data dictionaries

The lab reviewed which columns are mandatory (resslab-hub-data#137 and #138).
43 columns of the EBF, connection, ductile fracture and residual stress tables
become optional. Two become mandatory: `webdata` and `has_sem`.

This runs at backend startup, so the two mandatory columns get a value first.
A database with older data can still have empty ones:
- `webdata` is 1 when the specimen has a measured web distribution, else 0;
- `has_sem` is false, the SEM script sets it to true.

Braces are not here: the lab still has to decide the gusset plate columns.

On the way down the 43 columns are NOT NULL again. This fails if a row has no
value in one of them. The filled values stay.

Revision ID: 9e3c5b7a2d41
Revises: 7d2e9a4c1b85
Create Date: 2026-12-13 18:30:00.000000

"""

from alembic import op

# revision identifiers, used by Alembic.
revision = "9e3c5b7a2d41"
down_revision = "7d2e9a4c1b85"
branch_labels = None
depends_on = None

OPTIONAL = {
    "eccentric_braced_frame": (
        "h_n",
        "tw_n",
        "bf_n",
        "tf_n",
        "hw_n",
        "af_n",
        "aw_n",
        "a_n",
    ),
    "connection": (
        "electrode",
        "longitude",
    ),
    "ductile_fracture": (
        "piece",
        "location_coupon",
        "section_profile",
        "coupon_direction",
        "crack_opening_direction",
        "f_yn",
        "temperature",
        "nom_notch_width",
        "meas_notch_width",
        "step_fract",
        "fract_loc",
        "young_mod",
        "nu",
        "triax_avg_till_fr",
        "lode_at_fr",
        "lode_avg_till_fr",
        "peeq_at_fr",
        "cvgm_etamono",
        "cvgm_lambda",
        "swdfm_alpha_pos",
        "swdfm_alpha_neg",
        "swdfm_kappa",
        "swdfm_C",
        "swdfm_beta",
        "kk_alpha_1",
        "kk_alpha_2",
        "kk_beta_1",
        "kk_beta_2",
        "kk_d_cr",
        "link",
        "latitude",
        "longitude",
    ),
    "residual_stress": ("plot_sf",),
}

MANDATORY = {
    "residual_stress": "webdata",
    "ductile_fracture": "has_sem",
}


def upgrade():
    for table, names in OPTIONAL.items():
        for name in names:
            op.alter_column(table, name, nullable=True)

    op.execute(
        """
        UPDATE residual_stress
        SET webdata = CASE
            WHEN COALESCE("distribution_W1_count", 0) > 0 THEN 1 ELSE 0
        END
        WHERE webdata IS NULL
        """
    )
    op.execute("UPDATE ductile_fracture SET has_sem = false WHERE has_sem IS NULL")
    for table, name in MANDATORY.items():
        op.alter_column(table, name, nullable=False)


def downgrade():
    for table, name in MANDATORY.items():
        op.alter_column(table, name, nullable=True)
    for table, names in OPTIONAL.items():
        for name in names:
            op.alter_column(table, name, nullable=False)
