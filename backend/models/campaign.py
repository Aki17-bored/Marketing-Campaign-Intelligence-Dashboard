from sqlalchemy import Column, Integer, String, Float, Date
from sqlalchemy.orm import declarative_base
from core.database import Base

class CampaignPerformance(Base):
    __tablename__ = "campaign_performance"

    id = Column(Integer, primary_key=True, index=True)
    date = Column(Date, index=True)
    platform = Column(String(50), index=True)
    campaign_name = Column(String(100), index=True)
    ad_set = Column(String(100))
    impressions = Column(Integer)
    clicks = Column(Integer)
    ad_spend = Column(Float)
    conversions = Column(Integer, default=0, nullable=True)
    revenue = Column(Float, default=0.0, nullable=True)
    
    # Optional, we can calculate these on the fly or store them:
    ctr = Column(Float, nullable=True) # Click Through Rate
    cpc = Column(Float, nullable=True) # Cost Per Click
    roas = Column(Float, nullable=True) # Return on Ad Spend
