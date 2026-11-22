"""actually create incident number sequence"""
from alembic import op
revision = "54365aa24a76"
down_revision = "72c73aebefa3"
branch_labels = None
depends_on = None
def upgrade() -> None:
    op.execute(
        "CREATE SEQUENCE incident_number_seq START WITH 1043"
    )
def downgrade() -> None:
    op.execute(
        "DROP SEQUENCE incident_number_seq"
    )
