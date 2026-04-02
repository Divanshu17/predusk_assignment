"""Generic script to initialise the database tables."""

from app.database import engine, Base
import app.models  # noqa: F401 — ensure models are imported before create_all

if __name__ == "__main__":
    print("Creating database tables …")
    Base.metadata.create_all(bind=engine)
    print("Done.")
