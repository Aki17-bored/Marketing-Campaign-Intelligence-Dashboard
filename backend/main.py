from fastapi import FastAPI, UploadFile, File, Depends, HTTPException
from datetime import date, timedelta
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import func, text
import pandas as pd
import numpy as np
import io
from typing import List, Dict

from core.database import engine, Base, get_db
from models.campaign import CampaignPerformance
from models.lead import Lead
from schemas.schemas import Campaign, CampaignCreate, Lead as LeadSchema, LeadCreate, DashboardMetrics, QualityReport
from services.data_processor import DataProcessor

# Create database tables
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Marketing Campaign Intelligence Dashboard API")

# Enable CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/upload/campaigns", response_model=QualityReport)
async def upload_campaigns(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith(('.csv', '.xlsx')):
        raise HTTPException(status_code=400, detail="Invalid file format")
    
    contents = await file.read()
    if file.filename.endswith('.csv'):
        df = pd.read_csv(io.BytesIO(contents))
    else:
        df = pd.read_excel(io.BytesIO(contents))
    
    clean_df, quality = DataProcessor.clean_paid_marketing_data(df)
    
    if quality.get('error'):
        return quality
    
    # Efficient bulk save to database
    campaign_objects = []
    for _, row in clean_df.iterrows():
        campaign_objects.append({
            "date": pd.to_datetime(row['Date']).date(),
            "platform": row['Platform'],
            "campaign_name": row['Campaign Name'],
            "ad_set": row.get('Ad Set', ''),
            "impressions": int(row['Impressions']),
            "clicks": int(row['Clicks']),
            "ad_spend": float(row['Ad Spend']),
            "conversions": int(row.get('Conversions', 0)),
            "revenue": float(row.get('Revenue', 0.0)),
            "ctr": float(row['CTR']),
            "cpc": float(row['CPC']),
            "roas": float(row.get('ROAS', 0.0))
        })
    
    # Use bulk_insert_mappings for high speed with large datasets
    db.bulk_insert_mappings(CampaignPerformance, campaign_objects)
    db.commit()
    print(f"SUCCESS: Uploaded {len(campaign_objects)} campaign records.")
    return quality

@app.post("/upload/leads", response_model=QualityReport)
async def upload_leads(file: UploadFile = File(...), db: Session = Depends(get_db)):
    if not file.filename.endswith(('.csv', '.xlsx')):
        raise HTTPException(status_code=400, detail="Invalid file format")
    
    contents = await file.read()
    df = pd.read_csv(io.BytesIO(contents)) if file.filename.endswith('.csv') else pd.read_excel(io.BytesIO(contents))
    
    clean_df, quality_report = DataProcessor.clean_lead_data(df)
    
    if quality_report.get('error'):
        return quality_report
    
    # Efficient bulk save for leads
    lead_objects = []
    for _, row in clean_df.iterrows():
        lead_objects.append({
            "date": pd.to_datetime(row['Date']).date(),
            "lead_name": row['Lead Name'],
            "email": row['Email'],
            "phone_number": row['Phone Number'],
            "campaign_name": row['Campaign Name'],
            "platform": row['Platform'],
            "lead_source": row.get('Lead Source', ''),
            "lead_status": row.get('Lead Status', 'New')
        })
    
    db.bulk_insert_mappings(Lead, lead_objects)
    db.commit()
    print(f"SUCCESS: Uploaded {len(lead_objects)} lead records.")
    return quality_report

@app.post("/campaigns/add", response_model=CampaignCreate)
def add_campaign_record(campaign: CampaignCreate, db: Session = Depends(get_db)):
    # Calculate CTR and CPC
    ctr = (campaign.clicks / campaign.impressions * 100) if campaign.impressions > 0 else 0
    cpc = (campaign.ad_spend / campaign.clicks) if campaign.clicks > 0 else 0
    roas = (campaign.revenue / campaign.ad_spend) if getattr(campaign, 'revenue', 0.0) and campaign.ad_spend > 0 else 0
    
    db_campaign = CampaignPerformance(
        **campaign.dict(),
        ctr=ctr,
        cpc=cpc,
        roas=roas
    )
    db.add(db_campaign)
    db.commit()
    db.refresh(db_campaign)
    return db_campaign

@app.post("/leads/add", response_model=LeadSchema)
def add_lead_record(lead: LeadCreate, db: Session = Depends(get_db)):
    db_lead = Lead(
        **lead.dict()
    )
    db.add(db_lead)
    db.commit()
    db.refresh(db_lead)
    return db_lead

@app.delete("/clear")
def clear_data(db: Session = Depends(get_db)):
    db.query(CampaignPerformance).delete()
    db.query(Lead).delete()
    db.commit()
    return {"status": "success", "message": "All data cleared"}

@app.get("/metrics", response_model=DashboardMetrics)
def get_metrics(db: Session = Depends(get_db)):
    # Perform aggregation in SQL for extreme speed with 200k+ rows
    res = db.query(
        func.sum(CampaignPerformance.ad_spend).label('spend'),
        func.sum(CampaignPerformance.clicks).label('clicks'),
        func.sum(CampaignPerformance.impressions).label('impressions'),
        func.sum(CampaignPerformance.conversions).label('conversions'),
        func.sum(CampaignPerformance.revenue).label('revenue')
    ).first()
    
    if not res or not res.spend:
        return {
            "total_ad_spend": 0.0, "total_clicks": 0, "total_impressions": 0, "total_leads": 0,
            "avg_ctr": 0.0, "avg_cpl": 0.0, "avg_cpc": 0.0, "roas": 0.0, "conversion_rate": 0.0
        }

    total_leads_from_table = db.query(func.count(Lead.id)).scalar() or 0
    total_conversions = float(res.conversions or 0)
    total_leads = total_leads_from_table + total_conversions
    
    total_spend = float(res.spend or 0)
    total_clicks = int(res.clicks or 0)
    total_impressions = int(res.impressions or 0)
    total_revenue = float(res.revenue or 0)
    
    # Trend Calculation Logic (Last 30 days vs 30 days before that)
    max_date = db.query(func.max(CampaignPerformance.date)).scalar()
    spend_trend = clicks_trend = impr_trend = leads_trend = roas_trend = None
    
    if max_date:
        curr_end = max_date
        curr_start = max_date - timedelta(days=30)
        prev_start = curr_start - timedelta(days=30)
        
        curr_stats = db.query(
            func.sum(CampaignPerformance.ad_spend).label('spend'),
            func.sum(CampaignPerformance.clicks).label('clicks'),
            func.sum(CampaignPerformance.impressions).label('impressions'),
            func.sum(CampaignPerformance.conversions).label('conversions'),
            func.sum(CampaignPerformance.revenue).label('revenue')
        ).filter(CampaignPerformance.date >= curr_start).first()
        
        prev_stats = db.query(
            func.sum(CampaignPerformance.ad_spend).label('spend'),
            func.sum(CampaignPerformance.clicks).label('clicks'),
            func.sum(CampaignPerformance.impressions).label('impressions'),
            func.sum(CampaignPerformance.conversions).label('conversions'),
            func.sum(CampaignPerformance.revenue).label('revenue')
        ).filter(CampaignPerformance.date >= prev_start, CampaignPerformance.date < curr_start).first()
        
        def calculate_percent(current, previous):
            current = float(current or 0)
            previous = float(previous or 0)
            if previous == 0: return {"change": "0%", "trend": "up"}
            diff = ((current - previous) / previous) * 100
            return {"change": f"{abs(diff):.1f}%", "trend": "up" if diff >= 0 else "down"}

        spend_trend = calculate_percent(curr_stats.spend, prev_stats.spend)
        clicks_trend = calculate_percent(curr_stats.clicks, prev_stats.clicks)
        impr_trend = calculate_percent(curr_stats.impressions, prev_stats.impressions)
        leads_trend = calculate_percent(curr_stats.conversions, prev_stats.conversions)
        
        curr_ctr = (curr_stats.clicks / curr_stats.impressions * 100) if curr_stats.impressions and curr_stats.impressions > 0 else 0
        prev_ctr = (prev_stats.clicks / prev_stats.impressions * 100) if prev_stats.impressions and prev_stats.impressions > 0 else 0
        ctr_trend = calculate_percent(curr_ctr, prev_ctr)

        curr_cpc = (curr_stats.spend / curr_stats.clicks) if curr_stats.clicks and curr_stats.clicks > 0 else 0
        prev_cpc = (prev_stats.spend / prev_stats.clicks) if prev_stats.clicks and prev_stats.clicks > 0 else 0
        cpc_trend = calculate_percent(curr_cpc, prev_cpc)

        curr_cpl = (curr_stats.spend / curr_stats.conversions) if curr_stats.conversions and curr_stats.conversions > 0 else 0
        prev_cpl = (prev_stats.spend / prev_stats.conversions) if prev_stats.conversions and prev_stats.conversions > 0 else 0
        cpl_trend = calculate_percent(curr_cpl, prev_cpl)

        curr_conv = (curr_stats.conversions / curr_stats.clicks * 100) if curr_stats.clicks and curr_stats.clicks > 0 else 0
        prev_conv = (prev_stats.conversions / prev_stats.clicks * 100) if prev_stats.clicks and prev_stats.clicks > 0 else 0
        conv_rate_trend = calculate_percent(curr_conv, prev_conv)

    return {
        "total_ad_spend": total_spend,
        "total_clicks": total_clicks,
        "total_impressions": total_impressions,
        "total_leads": int(total_leads),
        "avg_ctr": (total_clicks / total_impressions * 100) if total_impressions > 0 else 0,
        "avg_cpl": (total_spend / total_leads) if total_leads > 0 else 0,
        "avg_cpc": (total_spend / total_clicks) if total_clicks > 0 else 0,
        "roas": (total_revenue / total_spend) if total_spend > 0 else 0,
        "conversion_rate": (total_leads / total_clicks * 100) if total_clicks > 0 else 0,
        "spend_trend": spend_trend,
        "clicks_trend": clicks_trend,
        "impressions_trend": impr_trend,
        "leads_trend": leads_trend,
        "roas_trend": roas_trend,
        "ctr_trend": ctr_trend,
        "cpc_trend": cpc_trend,
        "cpl_trend": cpl_trend,
        "conv_rate_trend": conv_rate_trend
    }

@app.get("/campaigns/performance")
def get_campaign_performance(db: Session = Depends(get_db)):
    # Use SQL GROUP BY for performance, limited to top 10 to keep charts clean
    results = db.query(
        CampaignPerformance.campaign_name,
        func.sum(CampaignPerformance.ad_spend).label('ad_spend'),
        func.sum(CampaignPerformance.clicks).label('clicks'),
        func.sum(CampaignPerformance.impressions).label('impressions'),
        func.sum(CampaignPerformance.conversions).label('conversions')
    ).group_by(CampaignPerformance.campaign_name).order_by(func.sum(CampaignPerformance.ad_spend).desc()).limit(10).all()
    
    if not results:
        return []
    
    data = []
    for r in results:
        # Get lead counts per campaign from Lead table
        l_count = db.query(func.count(Lead.id)).filter(Lead.campaign_name == r.campaign_name).scalar() or 0
        total_leads = l_count + (r.conversions or 0)
        
        data.append({
            "campaign_name": r.campaign_name,
            "ad_spend": float(r.ad_spend or 0),
            "clicks": int(r.clicks or 0),
            "impressions": int(r.impressions or 0),
            "leads": int(total_leads),
            "ctr": (r.clicks / r.impressions * 100) if r.impressions > 0 else 0,
            "cpl": (r.ad_spend / total_leads) if total_leads > 0 else 0
        })
    
    return data

@app.get("/marketing/platform-stats")
def get_platform_stats(db: Session = Depends(get_db)):
    # Use SQL GROUP BY for platform stats
    results = db.query(
        CampaignPerformance.platform,
        func.sum(CampaignPerformance.ad_spend).label('ad_spend'),
        func.sum(CampaignPerformance.clicks).label('clicks'),
        func.sum(CampaignPerformance.impressions).label('impressions')
    ).group_by(CampaignPerformance.platform).all()
    
    if not results:
        return []
    
    data = []
    for r in results:
        data.append({
            "platform": r.platform,
            "ad_spend": float(r.ad_spend or 0),
            "clicks": int(r.clicks or 0),
            "impressions": int(r.impressions or 0),
            "ctr": (r.clicks / r.impressions * 100) if r.impressions > 0 else 0,
            "cpc": (r.ad_spend / r.clicks) if r.clicks > 0 else 0
        })
    return data

@app.get("/analyze")
def analyze_reports(db: Session = Depends(get_db)):
    # SQL based analysis for speed
    stats = db.query(
        func.sum(CampaignPerformance.ad_spend).label('total_spend'),
        func.sum(CampaignPerformance.conversions).label('total_conv')
    ).first()
    
    lead_count = db.query(func.count(Lead.id)).scalar() or 0
    total_leads = lead_count + (float(stats.total_conv or 0))
    total_spend = float(stats.total_spend or 0)
    
    # Best platform
    best_p = db.query(
        CampaignPerformance.platform,
        func.sum(CampaignPerformance.clicks).label('clicks')
    ).group_by(CampaignPerformance.platform).order_by(func.sum(CampaignPerformance.clicks).desc()).first()
    
    # Best campaign
    best_c = db.query(
        CampaignPerformance.campaign_name,
        (func.sum(CampaignPerformance.ad_spend) / func.sum(CampaignPerformance.clicks)).label('cpc')
    ).group_by(CampaignPerformance.campaign_name).filter(CampaignPerformance.clicks > 0).order_by(text('(sum(ad_spend) / sum(clicks)) ASC')).first()
    
    best_platform = best_p.platform if best_p else "N/A"
    platform_click_count = int(best_p.clicks or 0) if best_p else 0
    best_campaign_name = best_c.campaign_name if best_c else "N/A"
    
    roi_status = "High" if (total_leads / (total_spend/1000) if total_spend > 0 else 0) > 5 else "Targeting"
    
    return {
        "status": "success",
        "insights": [
            f"The best performing platform is {best_platform} with {platform_click_count} clicks.",
            f"The most efficient campaign is '{best_campaign_name}' based on Cost Per Click.",
            f"Current lead generation efficiency is rated: {roi_status}.",
            "Recommended: Increase budget on Instagram Stories for better scale."
        ],
        "summary": {
            "best_platform": best_platform,
            "top_campaign": best_campaign_name,
            "lead_count": total_leads,
            "total_spend": total_spend
        }
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
