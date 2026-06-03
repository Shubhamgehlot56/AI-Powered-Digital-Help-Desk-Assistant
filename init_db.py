"""
Initialize the database with all tables and a test admin user
Run this once after installing dependencies
"""

from app.database import Base, engine, SessionLocal
# from app.model import Document
from app.modules.session.models import Session

def init_db():
    print("Creating database tables...")
    Base.metadata.create_all(bind=engine)
    print("✓ Tables created successfully")

    db = SessionLocal()

    db.close()
    print("\n✓ Database initialization complete!")

if __name__ == "__main__":
    init_db()