"use client";

import { useState } from "react";
import { X, Calendar, Layout, Target, MousePointer2, IndianRupee, Eye, User, Mail, Phone, Tag } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";

interface ManualEntryModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSuccess: () => void;
}

export function ManualEntryModal({ isOpen, onClose, onSuccess }: ManualEntryModalProps) {
    const [loading, setLoading] = useState(false);
    const [entryType, setEntryType] = useState<'campaign' | 'lead'>('campaign');
    const [formData, setFormData] = useState({
        date: new Date().toISOString().split('T')[0],
        platform: "Instagram",
        campaign_name: "",
        ad_set: "General",
        impressions: 0,
        clicks: 0,
        ad_spend: 0,
        // Lead specific
        lead_name: "",
        email: "",
        phone_number: "",
        lead_source: "Manual",
        lead_status: "New"
    });

    const resetForm = () => {
        setFormData({
            date: new Date().toISOString().split('T')[0],
            platform: "Instagram",
            campaign_name: "",
            ad_set: "General",
            impressions: 0,
            clicks: 0,
            ad_spend: 0,
            lead_name: "",
            email: "",
            phone_number: "",
            lead_source: "Manual",
            lead_status: "New"
        });
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            const endpoint = entryType === 'campaign' ? "campaigns/add" : "leads/add";
            await axios.post(`http://localhost:8000/${endpoint}`, formData);
            onSuccess();
            onClose();
            resetForm();
        } catch (err) {
            console.error("Failed to add record");
        } finally {
            setLoading(false);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ scale: 0.95, opacity: 0, y: 20 }}
                        animate={{ scale: 1, opacity: 1, y: 0 }}
                        exit={{ scale: 0.95, opacity: 0, y: 20 }}
                        className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-slate-200"
                    >
                        <div className="p-6 border-b border-slate-100 bg-slate-50">
                            <div className="flex justify-between items-center mb-6">
                                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                                    <Target className="w-5 h-5 text-blue-500" />
                                    Manual Data Entry
                                </h2>
                                <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-500">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="flex p-1 bg-slate-200/50 rounded-xl">
                                <button
                                    onClick={() => setEntryType('campaign')}
                                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${entryType === 'campaign' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Campaign Entry
                                </button>
                                <button
                                    onClick={() => setEntryType('lead')}
                                    className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${entryType === 'lead' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                                >
                                    Lead Entry
                                </button>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                        <Calendar className="w-3.5 h-3.5" /> Date
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={formData.date}
                                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                        <Layout className="w-3.5 h-3.5" /> Platform
                                    </label>
                                    <select
                                        value={formData.platform}
                                        onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                    >
                                        <option value="Instagram">Instagram</option>
                                        <option value="Facebook">Facebook</option>
                                        <option value="Google">Google</option>
                                        <option value="LinkedIn">LinkedIn</option>
                                    </select>
                                </div>
                            </div>

                            {entryType === 'campaign' ? (
                                <>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-slate-500 uppercase">Campaign Name</label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. Summer Sale 2024"
                                            value={formData.campaign_name}
                                            onChange={(e) => setFormData({ ...formData, campaign_name: e.target.value })}
                                            className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                        />
                                    </div>

                                    <div className="grid grid-cols-3 gap-4 border-t border-slate-100 pt-4 mt-2">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                                <Eye className="w-3.5 h-3.5" /> Impr.
                                            </label>
                                            <input
                                                type="number"
                                                required
                                                min="0"
                                                value={formData.impressions}
                                                onChange={(e) => setFormData({ ...formData, impressions: parseInt(e.target.value) || 0 })}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                                <MousePointer2 className="w-3.5 h-3.5" /> Clicks
                                            </label>
                                            <input
                                                type="number"
                                                required
                                                min="0"
                                                value={formData.clicks}
                                                onChange={(e) => setFormData({ ...formData, clicks: parseInt(e.target.value) || 0 })}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                                <IndianRupee className="w-3.5 h-3.5" /> Spend
                                            </label>
                                            <input
                                                type="number"
                                                required
                                                min="0"
                                                step="0.01"
                                                value={formData.ad_spend}
                                                onChange={(e) => setFormData({ ...formData, ad_spend: parseFloat(e.target.value) || 0 })}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                            />
                                        </div>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <div className="space-y-1.5">
                                        <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                            <User className="w-3.5 h-3.5" /> Lead Name
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            placeholder="e.g. John Doe"
                                            value={formData.lead_name}
                                            onChange={(e) => setFormData({ ...formData, lead_name: e.target.value })}
                                            className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                                <Mail className="w-3.5 h-3.5" /> Email
                                            </label>
                                            <input
                                                type="email"
                                                required
                                                placeholder="john@example.com"
                                                value={formData.email}
                                                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                                <Phone className="w-3.5 h-3.5" /> Phone
                                            </label>
                                            <input
                                                type="tel"
                                                required
                                                placeholder="9876543210"
                                                value={formData.phone_number}
                                                onChange={(e) => setFormData({ ...formData, phone_number: e.target.value })}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                            />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase">Campaign</label>
                                            <input
                                                type="text"
                                                required
                                                placeholder="e.g. Winter Sale"
                                                value={formData.campaign_name}
                                                onChange={(e) => setFormData({ ...formData, campaign_name: e.target.value })}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                            />
                                        </div>
                                        <div className="space-y-1.5">
                                            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                                <Tag className="w-3.5 h-3.5" /> Status
                                            </label>
                                            <select
                                                value={formData.lead_status}
                                                onChange={(e) => setFormData({ ...formData, lead_status: e.target.value })}
                                                className="w-full px-3 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all text-sm"
                                            >
                                                <option value="New">New</option>
                                                <option value="Contacted">Contacted</option>
                                                <option value="Interested">Interested</option>
                                                <option value="Converted">Converted</option>
                                            </select>
                                        </div>
                                    </div>
                                </>
                            )}

                            <button
                                type="submit"
                                disabled={loading}
                                className="w-full py-3 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg active:scale-[0.98] disabled:opacity-50 mt-4"
                            >
                                {loading ? "Adding..." : "Add Record"}
                            </button>
                        </form>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
