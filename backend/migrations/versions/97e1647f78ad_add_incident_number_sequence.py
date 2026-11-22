"""add incident number sequence

Revision ID: 97e1647f78ad
Revises: ab550af5654a
Create Date: 2026-11-15 19:14:06.899687

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '97e1647f78ad'
down_revision: Union[str, Sequence[str], None] = 'ab550af5654a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Upgrade schema."""
    pass


def downgrade() -> None:
    """Downgrade schema."""
    pass
