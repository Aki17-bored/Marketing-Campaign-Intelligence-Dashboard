from sqlalchemy import Column, Integer, String, Date
from core.database import Base

class Lead(Base):
    __tablename__ = "leads"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, index=True)
    lead_name = Column(String(100))
    email = Column(String(100), index=True)
    phone_number = Column(String(20))
    campaign_name = Column(String(100), index=True)
    platform = Column(String(50), index=True)
    lead_source = Column(String(100))
    lead_status = Column(String(50))
