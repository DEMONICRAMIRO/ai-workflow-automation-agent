"""Async SQLAlchemy engine and session factory.

Provides ``get_db`` — an async generator dependency for FastAPI route
injection.  Uses SQLAlchemy 2.0 async engine with SSL for Supabase.
"""

import ssl
import os
from dotenv import load_dotenv
from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "")

if DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgresql://", "postgresql+asyncpg://", 1
    )

ssl_context = ssl.create_default_context()
ssl_context.check_hostname = False
ssl_context.verify_mode = ssl.CERT_NONE

engine = create_async_engine(
    DATABASE_URL,
    connect_args={
        "ssl": ssl_context,
        "prepared_statement_cache_size": 0,
        "statement_cache_size": 0
    },
    pool_size=5,
    max_overflow=0,
    pool_timeout=30,
)
AsyncSessionLocal = async_sessionmaker(
    engine, class_=AsyncSession, expire_on_commit=False
)

async def get_db():
    async with AsyncSessionLocal() as session:
        yield session
