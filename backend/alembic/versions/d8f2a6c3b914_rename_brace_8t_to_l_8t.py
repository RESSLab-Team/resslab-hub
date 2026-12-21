"""rename the brace column _8t to l_8t

The data dictionary says l_8t, _8t was a typo. The `not_reported` lists
hold column names, so the name changes there too.

Revision ID: d8f2a6c3b914
Revises: c4b7e2a91d3f
Create Date: 2026-12-14 10:00:00.000000

"""

from alembic import op

# revision identifiers, used by Alembic.
revision = "d8f2a6c3b914"
down_revision = "c4b7e2a91d3f"
branch_labels = None
depends_on = None


def rename(old: str, new: str) -> None:
    op.alter_column("brace", old, new_column_name=new)
    op.execute(
        "UPDATE brace "
        f"SET not_reported = array_replace(not_reported, '{old}', '{new}') "
        f"WHERE '{old}' = ANY(not_reported)"
    )


def upgrade():
    rename("_8t", "l_8t")


def downgrade():
    rename("l_8t", "_8t")
