"""make six tensile coupon columns optional

The data dictionary of the tensile coupons now marks these columns as
nullable (resslab-hub-data#86): the final dimensions at fracture, the
ambient temperature, the investigator and the machine. Some labs don't
report them.

On the way down the columns are NOT NULL again. This fails if a row has
no value in one of them.

Revision ID: 7d2e9a4c1b85
Revises: 3cba9f5e994c
Create Date: 2026-12-01 14:30:00.000000

"""

from alembic import op

# revision identifiers, used by Alembic.
revision = "7d2e9a4c1b85"
down_revision = "3cba9f5e994c"
branch_labels = None
depends_on = None

TABLE = "tensile_coupon"
COLUMNS = (
    "eff_fractured_width__mm_",
    "eff_fractured_thickness__mm_",
    "avg_fractured_marked_gauge_length__mm_",
    "t_a__deg_c_",
    "investigator",
    "machine",
)


def upgrade():
    for name in COLUMNS:
        op.alter_column(TABLE, name, nullable=True)


def downgrade():
    for name in COLUMNS:
        op.alter_column(TABLE, name, nullable=False)
