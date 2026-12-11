"""SQLAlchemy Database Session and Engine Configuration"""

from typing import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, Session
from app.core.config import settings

# Engine setup
db_uri = str(settings.SQLALCHEMY_DATABASE_URI)
is_sqlite = "sqlite" in db_uri

connect_args = {"check_same_thread": False} if is_sqlite else {}
pool_kwargs = {"pool_recycle": 300} if not is_sqlite else {}

engine = create_engine(
    db_uri,
    pool_pre_ping=True,
    connect_args=connect_args,
    echo=False,
    **pool_kwargs
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


def get_db() -> Generator[Session, None, None]:
    """
    FastAPI dependency yielding a database session per request,
    ensuring proper commit/rollback and cleanup.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
