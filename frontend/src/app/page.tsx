"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/layout/Sidebar";
import { StatCard } from "@/components/ui/StatCard";
import { FileUpload } from "@/components/dashboard/FileUpload";
import { ManualEntryModal } from "@/components/dashboard/ManualEntryModal";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart as BarChartIcon,
  TrendingUp,
  Users,
  DollarSign,
  MousePointer2,
  Zap,
  Brain,
  ChevronRight,
  Sparkles,
  Plus,
  RefreshCcw,
  CheckCircle2,
  Download
} from "lucide-react";
import * as htmlToImage from "html-to-image";
import {
  BarChart as RechartsBarChart,
  LineChart as RechartsLineChart,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Bar,
  Cell
} from "recharts";
import axios from "axios";

// Empty state data for initial load
const EMPTY_FUNNEL = [
  { name: 'Impressions', value: 0, fill: '#3b82f6' },
  { name: 'Clicks', value: 0, fill: '#60a5fa' },
  { name: 'Leads', value: 0, fill: '#93c5fd' },
  { name: 'Conversion', value: 0, fill: '#bfdbfe' },
];

export default function Home() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [metrics, setMetrics] = useState<any>(null);
  const [campaignData, setCampaignData] = useState<any[]>([]);
  const [platformData, setPlatformData] = useState<any[]>([]);
  const [showToast, setShowToast] = useState(false);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [showManualModal, setShowManualModal] = useState(false);

  const handleAnalyze = async () => {
    setAnalysisLoading(true);
    try {
      const res = await axios.get("http://localhost:8000/analyze");
      setAnalysisData(res.data);
      setShowAnalysisModal(true);
      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (err) {
      console.error("Analysis failed");
    } finally {
      setAnalysisLoading(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      const res = await axios.get("http://localhost:8000/metrics");
      setMetrics(res.data);

      const campaignRes = await axios.get("http://localhost:8000/campaigns/performance");
      setCampaignData(campaignRes.data);

      const platformRes = await axios.get("http://localhost:8000/marketing/platform-stats");
      setPlatformData(platformRes.data);

      setShowToast(true);
      setTimeout(() => setShowToast(false), 3000);
    } catch (err) {
      console.error("Error fetching data");
    }
  };

  useEffect(() => {
    const initApp = async () => {
      try {
        await axios.delete("http://localhost:8000/clear");
      } catch (err) {
        console.error("Error clearing initial data", err);
      }
      fetchMetrics();
    };
    initApp();
  }, []);

  const handleDownloadChart = async (elementId: string, filename: string) => {
    const element = document.getElementById(elementId);
    if (!element) return;
    try {
      // html-to-image is much more compatible with Tailwind v4's modern CSS engine
      const dataUrl = await htmlToImage.toPng(element, {
        backgroundColor: '#f8fafc', // Matches site background
        style: {
          borderRadius: '16px',
        },
        pixelRatio: 2 // High resolution capture
      });
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error("Error downloading chart", err);
    }
  };

  const renderFunnel = () => {
    const funnelData = metrics ? [
      { name: 'Impressions', value: metrics.total_clicks * 20, fill: '#3b82f6' },
      { name: 'Clicks', value: metrics.total_clicks, fill: '#60a5fa' },
      { name: 'Leads', value: metrics.total_leads, fill: '#93c5fd' },
      { name: 'Conversion', value: Math.round(metrics.conversion_rate * 100), fill: '#bfdbfe' },
    ] : EMPTY_FUNNEL;

    return (
      <div id="funnel-container" className="h-[250px] w-full flex items-center bg-white p-4 rounded-xl">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={funnelData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={100}
              paddingAngle={5}
              dataKey="value"
            >
              {funnelData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.fill} />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
        <div className="flex flex-col gap-4 pr-10">
          {funnelData.map((item) => (
            <div key={item.name} className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.fill }}></div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-bold">{item.name}</span>
                <span className="text-sm font-bold">{item.value.toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const renderDashboard = () => (
    <>
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-semibold text-slate-900">Key Performance Indicators</h3>
        <button
          onClick={() => handleDownloadChart("kpi-metrics", "kpi-summary.png")}
          className="px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium hover:bg-slate-50 transition-all flex items-center gap-2 active:scale-95 shadow-sm"
        >
          <Download className="w-4 h-4 text-slate-500" />
          Download Summary
        </button>
      </div>
      <div id="kpi-metrics" className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6 mb-10 p-4 bg-slate-50/50 rounded-2xl">
        <StatCard
          title="Ad Spend"
          value={metrics && metrics.total_ad_spend > 0 ? `₹${metrics.total_ad_spend.toLocaleString()}` : "₹0"}
          icon={<DollarSign className="w-4 h-4" />}
          trend={metrics?.spend_trend?.trend}
          change={metrics?.spend_trend?.change}
        />
        <StatCard
          title="Clicks"
          value={metrics && metrics.total_clicks > 0 ? metrics.total_clicks.toLocaleString() : "0"}
          icon={<MousePointer2 className="w-4 h-4" />}
          trend={metrics?.clicks_trend?.trend}
          change={metrics?.clicks_trend?.change}
        />
        <StatCard
          title="Impressions"
          value={metrics && metrics.total_impressions > 0 ? metrics.total_impressions.toLocaleString() : "0"}
          icon={<BarChartIcon className="w-4 h-4" />}
          trend={metrics?.impressions_trend?.trend}
          change={metrics?.impressions_trend?.change}
        />
        <StatCard
          title="Leads"
          value={metrics && metrics.total_leads > 0 ? metrics.total_leads.toLocaleString() : "0"}
          icon={<Users className="w-4 h-4" />}
          trend={metrics?.leads_trend?.trend}
          change={metrics?.leads_trend?.change}
        />
        <StatCard
          title="Conversion Rate"
          value={metrics && metrics.conversion_rate > 0 ? `${metrics.conversion_rate.toFixed(2)}%` : "0%"}
          icon={<Zap className="w-4 h-4" />}
          trend={metrics?.conv_rate_trend?.trend}
          change={metrics?.conv_rate_trend?.change}
        />
        <StatCard
          title="Avg. CTR"
          value={metrics && metrics.avg_ctr > 0 ? `${metrics.avg_ctr.toFixed(2)}%` : "0%"}
          icon={<MousePointer2 className="w-4 h-4" />}
          trend={metrics?.ctr_trend?.trend}
          change={metrics?.ctr_trend?.change}
        />
        <StatCard
          title="Avg. CPC"
          value={metrics && metrics.avg_cpc > 0 ? `₹${metrics.avg_cpc.toFixed(2)}` : "₹0"}
          icon={<TrendingUp className="w-4 h-4" />}
          trend={metrics?.cpc_trend?.trend}
          change={metrics?.cpc_trend?.change}
        />
        <StatCard
          title="Avg. CPL"
          value={metrics && metrics.avg_cpl > 0 ? `₹${metrics.avg_cpl.toFixed(2)}` : "₹0"}
          icon={<TrendingUp className="w-4 h-4" />}
          trend={metrics?.cpl_trend?.trend}
          change={metrics?.cpl_trend?.change}
        />
        <StatCard
          title="ROAS"
          value={metrics && metrics.roas > 0 ? `${metrics.roas.toFixed(2)}x` : "0x"}
          icon={<BarChartIcon className="w-4 h-4" />}
          trend={metrics?.roas_trend?.trend}
          change={metrics?.roas_trend?.change}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-10">
        <div className="lg:col-span-2 glass p-6 rounded-2xl">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-semibold">Campaign Performance</h3>
            <div className="flex items-center gap-4">
              <div className="text-xs text-muted-foreground flex gap-3">
                <span className="flex items-center gap-1"><div className="w-2 h-2 bg-primary rounded-full"></div> Leads</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 bg-primary/30 rounded-full"></div> Clicks</span>
              </div>
              <button
                onClick={() => handleDownloadChart("campaign-chart", "campaign-performance.png")}
                className="text-xs font-medium flex items-center gap-1 text-slate-500 hover:text-slate-900 transition-colors"
                title="Download Chart"
              >
                <Download className="w-3 h-3" />
                Download
              </button>
            </div>
          </div>
          <div id="campaign-chart" className="h-[300px] w-full bg-white p-2 rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={campaignData.length > 0 ? campaignData : []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="campaign_name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} dy={10} />
                <YAxis yAxisId="left" orientation="left" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px', color: '#0f172a' }}
                  itemStyle={{ fontSize: '12px' }}
                />
                <Bar yAxisId="left" dataKey="clicks" name="Clicks" fill="rgba(59, 130, 246, 0.2)" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="leads" name="Leads" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass p-6 rounded-2xl shadow-xl">
          <h3 className="text-lg font-semibold mb-6">Import Data</h3>
          <div className="space-y-6">
            <FileUpload type="campaigns" title="Campaign Performance" onSuccess={fetchMetrics} />
            <FileUpload type="leads" title="Lead Generation" onSuccess={fetchMetrics} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass p-6 rounded-2xl">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-semibold">Conversion Funnel</h3>
            <button
              onClick={() => handleDownloadChart("funnel-container", "conversion-funnel.png")}
              className="text-xs font-medium flex items-center gap-1 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <Download className="w-3 h-3" />
              Download
            </button>
          </div>
          {renderFunnel()}
        </div>

        <div className="glass p-6 rounded-2xl">
          <h3 className="text-lg font-semibold mb-6">AI Insights</h3>
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-primary/5 border border-primary/10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-primary/20 text-primary">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-semibold">Platform Recommendation</h4>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed italic">
                {analysisData ? analysisData.insights[0] : "Please upload your campaign data and click 'Analyze Report' to generate your first AI growth strategy."}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-500">
                  <Zap className="w-4 h-4" />
                </div>
                <h4 className="text-sm font-semibold">Efficiency Watch</h4>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed italic">
                {analysisData ? analysisData.insights[1] : "Individual campaign performance insights will appear here once you process your reports."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </>
  );

  const renderPaidMarketing = () => (
    <div className="animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        <div className="glass p-6 rounded-2xl">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-semibold">Platform Spend vs Clicks</h3>
            <button
              onClick={() => handleDownloadChart("spend-chart", "platform-spend.png")}
              className="text-xs font-medium flex items-center gap-1 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <Download className="w-3 h-3" />
              Download
            </button>
          </div>
          <div id="spend-chart" className="h-[350px] w-full bg-white p-2 rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsBarChart data={platformData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="platform" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px' }}
                />
                <Bar dataKey="ad_spend" name="Spend (₹)" fill="#8b5cf6" radius={[4, 4, 0, 0]} />
                <Bar dataKey="clicks" name="Clicks" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </RechartsBarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="glass p-6 rounded-2xl">
          <div className="flex justify-between items-center mb-8">
            <h3 className="text-lg font-semibold">Efficiency Metrics (CPC)</h3>
            <button
              onClick={() => handleDownloadChart("efficiency-chart", "efficiency-metrics.png")}
              className="text-xs font-medium flex items-center gap-1 text-slate-500 hover:text-slate-900 transition-colors"
            >
              <Download className="w-3 h-3" />
              Download
            </button>
          </div>
          <div id="efficiency-chart" className="h-[350px] w-full bg-white p-2 rounded-lg">
            <ResponsiveContainer width="100%" height="100%">
              <RechartsLineChart data={platformData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="platform" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="cpc" name="Cost Per Click (₹)" stroke="#f43f5e" strokeWidth={3} dot={{ fill: '#f43f5e', r: 6 }} />
                <Line type="monotone" dataKey="ctr" name="CTR (%)" stroke="#10b981" strokeWidth={3} dot={{ fill: '#10b981', r: 6 }} />
              </RechartsLineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="glass p-6 rounded-2xl overflow-hidden">
        <h3 className="text-lg font-semibold mb-6">Platform Data Breakdown</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-border/50">
                <th className="pb-4 font-semibold text-sm">Platform</th>
                <th className="pb-4 font-semibold text-sm">Impressions</th>
                <th className="pb-4 font-semibold text-sm">Clicks</th>
                <th className="pb-4 font-semibold text-sm">Ad Spend</th>
                <th className="pb-4 font-semibold text-sm">CTR (%)</th>
                <th className="pb-4 font-semibold text-sm">CPC (₹)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/30">
              {platformData.map((plat) => (
                <tr key={plat.platform} className="hover:bg-slate-50 transition-colors">
                  <td className="py-4 text-sm font-medium">{plat.platform}</td>
                  <td className="py-4 text-sm text-slate-500">{plat.impressions.toLocaleString()}</td>
                  <td className="py-4 text-sm text-slate-500">{plat.clicks.toLocaleString()}</td>
                  <td className="py-4 text-sm text-slate-500">₹{plat.ad_spend.toLocaleString()}</td>
                  <td className="py-4 text-sm font-medium text-emerald-600">{plat.ctr.toFixed(2)}%</td>
                  <td className="py-4 text-sm font-medium text-rose-600">₹{plat.cpc.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex bg-slate-50 min-h-screen">
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="flex-1 ml-64 p-8">
        <header className="flex justify-between items-center mb-10">
          <div>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              {activeTab === 'dashboard' ? 'Campaign Intelligence' : 'Paid Marketing Analytics'}
            </h2>
            <p className="text-slate-500">
              {activeTab === 'dashboard'
                ? 'Track and optimize your marketing performance across all platforms.'
                : 'Detailed breakdown of spending and efficiency across your advertising platforms.'}
            </p>
          </div>
          <div className="flex gap-4">
            <button
              onClick={() => setShowManualModal(true)}
              className="px-4 py-2 border border-slate-200 bg-white rounded-lg text-sm font-medium hover:bg-slate-50 transition-all flex items-center gap-2 active:scale-95 shadow-sm"
            >
              <Plus className="w-4 h-4 text-blue-600" />
              Add Data
            </button>
            <button
              onClick={handleAnalyze}
              disabled={analysisLoading}
              className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all flex items-center gap-2 shadow-lg hover:shadow-xl active:scale-95 disabled:opacity-50"
            >
              {analysisLoading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Sparkles className="w-4 h-4 text-amber-400" />}
              {analysisLoading ? "Analyzing..." : "Analyze Report"}
            </button>
          </div>
        </header>

        {activeTab === 'dashboard' ? renderDashboard() : renderPaidMarketing()}
      </main>

      <AnimatePresence>
        {showAnalysisModal && analysisData && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowAnalysisModal(false)}
              className="absolute inset-0 bg-slate-900/40 backdrop-blur-md"
            />
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200"
            >
              <div className="p-8 border-b border-slate-100 bg-slate-50">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-slate-900 text-amber-400">
                    <Brain className="w-6 h-6" />
                  </div>
                  <h2 className="text-2xl font-bold text-slate-900">Advanced Analytics Report</h2>
                </div>
                <p className="text-slate-500">AI-generated insights based on your campaign and lead data.</p>
              </div>

              <div className="p-8">
                <div className="grid grid-cols-2 gap-4 mb-8">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Top Platform</p>
                    <p className="text-lg font-bold text-slate-900">{analysisData.summary.best_platform}</p>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100">
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Top Campaign</p>
                    <p className="text-lg font-bold text-slate-900 truncate">{analysisData.summary.top_campaign}</p>
                  </div>
                </div>

                <div className="space-y-4 mb-8">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-amber-500" />
                    Key Insights
                  </h3>
                  {analysisData.insights.map((insight: string, i: number) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="flex gap-3 p-4 rounded-xl bg-slate-50 border border-slate-100 text-sm text-slate-600 hover:border-slate-200 transition-colors"
                    >
                      <ChevronRight className="w-5 h-5 text-slate-300 shrink-0" />
                      {insight}
                    </motion.div>
                  ))}
                </div>

                <button
                  onClick={() => setShowAnalysisModal(false)}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl font-bold hover:bg-slate-800 transition-all shadow-lg active:scale-[0.98]"
                >
                  Close Analysis
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.9 }}
            className="fixed bottom-10 right-10 bg-slate-900 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 z-50 border border-white/10"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center shadow-lg">
              <CheckCircle2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold">Dashboard Updated</p>
              <p className="text-xs text-white/60">New insights are now visible.</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <ManualEntryModal
        isOpen={showManualModal}
        onClose={() => setShowManualModal(false)}
        onSuccess={fetchMetrics}
      />
    </div>
  );
}
