"""add the axial load limits p_kn_c and p_kn_t to the column bases (#232)

When the axial load varied during the test, `p_kn` is empty. The maximum
compression (positive) goes in `p_kn_c` and the maximum tension
(negative) in `p_kn_t`.

Revision ID: a7c3e9d1f582
Revises: d8f2a6c3b914
Create Date: 2026-12-14 15:00:00.000000

"""

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = "a7c3e9d1f582"
down_revision = "d8f2a6c3b914"
branch_labels = None
depends_on = None


def upgrade():
    op.add_column("column_base", sa.Column("p_kn_c", sa.Float(), nullable=True))
    op.add_column("column_base", sa.Column("p_kn_t", sa.Float(), nullable=True))


def downgrade():
    op.drop_column("column_base", "p_kn_t")
    op.drop_column("column_base", "p_kn_c")
