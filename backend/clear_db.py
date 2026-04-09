from sqlalchemy import text
from core.database import SessionLocal

def clear_db():
    print("Clearing database...")
    db = SessionLocal()
    try:
        db.execute(text("DELETE FROM campaign_performance"))
        db.execute(text("DELETE FROM leads"))
        db.commit()
        print("Done!")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    clear_db()
