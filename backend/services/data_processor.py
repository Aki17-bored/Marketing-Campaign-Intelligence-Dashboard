import pandas as pd
import numpy as np
import re
from typing import Tuple, List, Dict
from datetime import datetime

class DataProcessor:
    @staticmethod
    def _normalize_columns(df: pd.DataFrame) -> pd.DataFrame:
        """Standardize column names to the internal standard and prevent duplicates."""
        # Use lowercase-snake_case as the lookup key base
        rename_map = {
            'date': 'Date', 'day': 'Date', 'dt': 'Date',
            'platform': 'Platform', 'source': 'Platform', 'network': 'Platform', 'channel': 'Platform', 
            'publisher': 'Platform', 'traffic_source': 'Platform', 'site': 'Platform',
            'channel_used': 'Platform', 'media': 'Platform',
            'campaign_name': 'Campaign Name', 'campaign': 'Campaign Name', 'adv_campaign': 'Campaign Name',
            'camp_name': 'Campaign Name', 'ad_campaign': 'Campaign Name', 'company': 'Campaign Name',
            'campaign_type': 'Campaign Name', 'id': 'Campaign ID', 'campaign_id': 'Campaign ID',
            'ad_set': 'Ad Set', 'ad_set_name': 'Ad Set', 'adset': 'Ad Set',
            'impressions': 'Impressions', 'imprs': 'Impressions', 'views': 'Impressions',
            'clicks': 'Clicks', 'clks': 'Clicks',
            'ad_spend': 'Ad Spend', 'spend': 'Ad Spend', 'adspend': 'Ad Spend', 'cost': 'Ad Spend', 
            'ad_spend_inr': 'Ad Spend', 'ad_spend_usd': 'Ad Spend', 'amount_spent': 'Ad Spend',
            'ctr': 'CTR', 'click_through_rate': 'CTR',
            'cpc': 'CPC', 'cost_per_click': 'CPC',
            'lead_name': 'Lead Name', 'name': 'Lead Name', 'full_name': 'Lead Name',
            'email': 'Email', 'email_address': 'Email',
            'phone_number': 'Phone Number', 'phone': 'Phone Number', 'contact': 'Phone Number', 'mobile': 'Phone Number',
            'lead_source': 'Lead Source', 'lead_status': 'Lead Status', 'status': 'Lead Status',
            'conversions': 'Conversions', 'leads': 'Conversions', 'results': 'Conversions',
            'revenue': 'Revenue', 'revenue_inr': 'Revenue', 'revenue_usd': 'Revenue', 'total_revenue': 'Revenue',
            'conversions_value': 'Revenue'
        }
        
        assigned_targets = set()
        new_columns = []

        def normalize_name(name):
            if pd.isna(name): return f"unknown_{len(new_columns)}"
            raw_name = str(name).strip()
            key = re.sub(r'[^a-z0-9]+', '_', raw_name.lower()).strip('_')
            
            target = None
            if key in rename_map: target = rename_map[key]
            
            if not target:
                # Handle currency suffixes
                stripped_key = re.sub(r'(_inr|_usd|_eur|_gbp|_inr_|_usd_)$', '', key)
                if stripped_key in rename_map: target = rename_map[stripped_key]
            
            if not target:
                # 3. Robust partial matching
                if 'spend' in key or 'cost' in key: target = 'Ad Spend'
                elif 'click' in key and 'rate' not in key: target = 'Clicks'
                elif 'impression' in key: target = 'Impressions'
                elif 'revenue' in key: target = 'Revenue'
                elif 'campaign' in key: target = 'Campaign Name'
                elif 'platform' in key or 'network' in key or 'source' in key: target = 'Platform'
                elif 'date' in key or 'time' in key: target = 'Date'
                elif 'lead' in key and 'name' in key: target = 'Lead Name'
                elif 'phone' in key or 'mobile' in key: target = 'Phone Number'
                elif 'email' in key: target = 'Email'
                elif ('conversion' in key or 'results' in key) and 'rate' not in key: target = 'Conversions'
                elif ('conversion' in key or 'results' in key) and 'rate' in key: target = 'Conversion Rate'
                elif 'channel' in key or 'media' in key or 'site' in key: target = 'Platform'

            # PREVENT DUPLICATES:
            # Only assign the target if it hasn't been used yet.
            # This prevents files with both "Company" and "Channel_Used" from having two "Platform" columns.
            if target and target not in assigned_targets:
                assigned_targets.add(target)
                return target
            
            return raw_name

        # Map all columns
        df.columns = [normalize_name(c) for c in df.columns]

        # Final check for core columns via fallback if still missing
        if 'Platform' not in df.columns:
            for c in df.columns:
                if any(x in c.lower() for x in ['channel', 'media', 'source', 'site', 'vendor']):
                    if 'Platform' not in assigned_targets:
                        df = df.rename(columns={c: 'Platform'})
                        assigned_targets.add('Platform')
                        break
        
        if 'Campaign Name' not in df.columns:
            for c in df.columns:
                if any(x in c.lower() for x in ['campaign', 'adv', 'promo', 'offer', 'ad_group', 'adgroup']):
                    if c != 'Platform' and 'Campaign Name' not in assigned_targets:
                        df = df.rename(columns={c: 'Campaign Name'})
                        assigned_targets.add('Campaign Name')
                        break

        print(f"DEBUG: Processed columns: {df.columns.tolist()}")
        return df

    @staticmethod
    def clean_paid_marketing_data(df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict]:
        total_rows = len(df)
        df = DataProcessor._normalize_columns(df)
        
        # Defensive check for required columns
        required_cols = ['Date', 'Platform', 'Campaign Name', 'Impressions', 'Clicks', 'Ad Spend']
        missing_cols = [c for c in required_cols if c not in df.columns]
        
        if missing_cols:
            print(f"ERROR: Missing columns: {missing_cols}")
            print(f"DEBUG: Found columns: {df.columns.tolist()}")
            return df, {"total_uploaded_rows": total_rows, "error": f"Missing columns: {missing_cols}", "clean_data_used": 0}

        # Handling missing values
        invalid_records = df[df[required_cols].isnull().any(axis=1)]
        df = df.dropna(subset=required_cols)
        
        # Clean numeric formatting before logical operations
        for col in ['Impressions', 'Clicks', 'Ad Spend', 'Conversions', 'Revenue', 'ROI', 'Conversion Rate']:
            if col in df.columns:
                df[col] = df[col].astype(str).str.replace(r'[^\d.]', '', regex=True)
                df[col] = pd.to_numeric(df[col], errors='coerce').fillna(0)
        
        # Logical validation
        logical_errors = df[(df['Clicks'] > df['Impressions']) | (df['Ad Spend'] < 0)]
        df = df[(df['Clicks'] <= df['Impressions']) & (df['Ad Spend'] >= 0)]
        
        # Ensure correct types to avoid NaN breaking the database
        df['Date'] = pd.to_datetime(df['Date'], errors='coerce')
        date_errors = df[df['Date'].isnull()]
        df = df.dropna(subset=['Date'])
        
        # Fill NaN in strings with empty string
        df['Ad Set'] = df.get('Ad Set', pd.Series(dtype=str)).fillna('')
        df['Platform'] = df['Platform'].fillna('')
        df['Campaign Name'] = df['Campaign Name'].fillna('')
        
        # Conversions logic: Calculate if missing but rate is available
        if 'Conversions' not in df.columns or df['Conversions'].sum() < 1:
            if 'Conversion Rate' in df.columns:
                # Use the clean Conversion Rate we prepped
                df['Conversions'] = (df['Clicks'] * df['Conversion Rate']).round().astype(int)
            else:
                df['Conversions'] = 0
            
        # Revenue logic: Derive from ROI if missing
        if 'Revenue' not in df.columns or df['Revenue'].sum() < 1:
            if 'ROI' in df.columns:
                df['Revenue'] = (df['Ad Spend'] * df['ROI']).round(2)
            else:
                df['Revenue'] = 0.0
        
        # Calculate CTR and CPC and ROAS
        df['CTR'] = (df['Clicks'] / df['Impressions'] * 100).fillna(0)
        df['CPC'] = (df['Ad Spend'] / df['Clicks']).replace([np.inf, -np.inf], 0).fillna(0)
        df['ROAS'] = (df['Revenue'] / df['Ad Spend']).replace([np.inf, -np.inf], 0).fillna(0)
        
        quality_report = {
            "total_uploaded_rows": total_rows,
            "invalid_records": len(invalid_records) + len(logical_errors),
            "clean_data_used": len(df)
        }
        
        return df, quality_report

    @staticmethod
    def clean_lead_data(df: pd.DataFrame) -> Tuple[pd.DataFrame, Dict]:
        total_rows = len(df)
        df = DataProcessor._normalize_columns(df)
        
        # Required columns for leads
        required_lead_cols = ['Date', 'Lead Name', 'Email', 'Phone Number', 'Campaign Name', 'Platform']
        missing_lead_cols = [c for c in required_lead_cols if c not in df.columns]
        
        if missing_lead_cols:
            return df, {"total_uploaded_rows": total_rows, "error": f"Missing columns: {missing_lead_cols}", "clean_data_used": 0}

        # 1. Remove test leads (Name or Email contain "test")
        test_leads = df[
            df['Lead Name'].str.contains('test', case=False, na=False) | 
            df['Email'].str.contains('test', case=False, na=False)
        ]
        df = df[~df.index.isin(test_leads.index)]
        
        # Date parsing
        df['Date'] = pd.to_datetime(df['Date'], errors='coerce')
        df = df.dropna(subset=['Date'])
        
        # Clean strings
        df['Platform'] = df['Platform'].fillna('')
        df['Campaign Name'] = df['Campaign Name'].fillna('')
        df['Lead Source'] = df.get('Lead Source', pd.Series(dtype=str)).fillna('')
        df['Lead Status'] = df.get('Lead Status', pd.Series(dtype=str)).fillna('New')
        
        # 2. Remove invalid phone numbers (9999999999 or 1234567890)
        invalid_phones = ["9999999999", "1234567890"]
        dummy_leads_phone = df[df['Phone Number'].astype(str).isin(invalid_phones)]
        df = df[~df.index.isin(dummy_leads_phone.index)]
        
        # 3. Remove duplicates based on Email and Phone Number
        duplicates = df[df.duplicated(subset=['Email', 'Phone Number'], keep='first')]
        df = df.drop_duplicates(subset=['Email', 'Phone Number'], keep='first')
        
        quality_report = {
            "total_uploaded_rows": total_rows,
            "test_leads_removed": len(test_leads) + len(dummy_leads_phone),
            "duplicates_removed": len(duplicates),
            "clean_data_used": len(df)
        }
        
        return df, quality_report

    @staticmethod
    def calculate_metrics(campaign_df: pd.DataFrame, lead_df: pd.DataFrame) -> Dict:
        # Aggregate campaign data
        total_spend = campaign_df['ad_spend'].sum()
        total_clicks = campaign_df['clicks'].sum()
        total_impressions = campaign_df['impressions'].sum()
        total_revenue = campaign_df['revenue'].sum() if not campaign_df.empty and 'revenue' in campaign_df.columns else 0.0
        
        # Aggregate lead data
        total_leads = len(lead_df)
        if not campaign_df.empty and 'conversions' in campaign_df.columns:
            total_leads += int(campaign_df['conversions'].sum())
            
        # Metrics calculation
        ctr = (total_clicks / total_impressions * 100) if total_impressions > 0 else 0
        cpl = (total_spend / total_leads) if total_leads > 0 else 0
        cpc = (total_spend / total_clicks) if total_clicks > 0 else 0
        roas = (total_revenue / total_spend) if total_spend > 0 else 0
        conversion_rate = (total_leads / total_clicks * 100) if total_clicks > 0 else 0
        
        return {
            "total_ad_spend": float(total_spend),
            "total_clicks": int(total_clicks),
            "total_impressions": int(total_impressions),
            "total_leads": int(total_leads),
            "avg_ctr": float(ctr),
            "avg_cpl": float(cpl),
            "avg_cpc": float(cpc),
            "roas": float(roas),
            "conversion_rate": float(conversion_rate)
        }
