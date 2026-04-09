from pydantic import BaseModel
from datetime import date
from typing import Optional, List

class CampaignBase(BaseModel):
    date: date
    platform: str
    campaign_name: str
    ad_set: Optional[str] = None
    impressions: int
    clicks: int
    ad_spend: float
    conversions: Optional[int] = 0
    revenue: Optional[float] = 0.0

class CampaignCreate(CampaignBase):
    pass

class Campaign(CampaignBase):
    id: int
    ctr: Optional[float] = None
    cpc: Optional[float] = None
    roas: Optional[float] = None

    class Config:
        from_attributes = True

class LeadBase(BaseModel):
    date: date
    lead_name: str
    email: str
    phone_number: str
    campaign_name: str
    platform: str
    lead_source: Optional[str] = None
    lead_status: Optional[str] = None

class LeadCreate(LeadBase):
    pass

class Lead(LeadBase):
    id: int

    class Config:
        from_attributes = True

class TrendInfo(BaseModel):
    change: str
    trend: str # 'up' or 'down'

class DashboardMetrics(BaseModel):
    total_ad_spend: float
    total_clicks: int
    total_impressions: int
    total_leads: int
    avg_ctr: float
    avg_cpl: float
    avg_cpc: float
    roas: float
    conversion_rate: float
    # Trends
    spend_trend: Optional[TrendInfo] = None
    clicks_trend: Optional[TrendInfo] = None
    impressions_trend: Optional[TrendInfo] = None
    leads_trend: Optional[TrendInfo] = None
    roas_trend: Optional[TrendInfo] = None
    ctr_trend: Optional[TrendInfo] = None
    cpc_trend: Optional[TrendInfo] = None
    cpl_trend: Optional[TrendInfo] = None
    conv_rate_trend: Optional[TrendInfo] = None

class QualityReport(BaseModel):
    total_uploaded_rows: int
    invalid_records: Optional[int] = 0
    test_leads_removed: Optional[int] = 0
    duplicates_removed: Optional[int] = 0
    clean_data_used: int
    error: Optional[str] = None
