"""store stiffness_coefficient of the HSS columns with its decimals

The column was an integer. The Sato 2018 tests have values between 3.26 and
3.78, and the upload cut them to 3 (resslab-hub-data#140).

This does not bring the decimals back. The HSS table must be uploaded again.

Revision ID: b5d1f8e36a27
Revises: a7c3e9d1f582
Create Date: 2026-12-22 17:30:00.000000

"""

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision = "b5d1f8e36a27"
down_revision = "a7c3e9d1f582"
branch_labels = None
depends_on = None


def upgrade():
    op.alter_column(
        "hss_column",
        "stiffness_coefficient",
        existing_type=sa.SmallInteger(),
        type_=sa.Float(),
        existing_nullable=False,
    )


def downgrade():
    # trunc, like the upload did: a plain cast rounds 3.78 to 4.
    op.alter_column(
        "hss_column",
        "stiffness_coefficient",
        existing_type=sa.Float(),
        type_=sa.SmallInteger(),
        existing_nullable=False,
        postgresql_using="trunc(stiffness_coefficient)::smallint",
    )
