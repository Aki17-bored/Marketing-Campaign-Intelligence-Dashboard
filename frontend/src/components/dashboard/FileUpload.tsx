"use client";

import { useState } from "react";
import { Upload, X, CheckCircle2, AlertCircle, FileText } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import { cn } from "@/lib/utils";

interface FileUploadProps {
    type: 'campaigns' | 'leads';
    onSuccess: (report: any) => void;
    title: string;
}

export function FileUpload({ type, onSuccess, title }: FileUploadProps) {
    const [file, setFile] = useState<File | null>(null);
    const [uploading, setUploading] = useState(false);
    const [report, setReport] = useState<any | null>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            setFile(e.target.files[0]);
            setReport(null); // Clear previous reports/errors
        }
    };

    const handleUpload = async () => {
        if (!file) return;
        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await axios.post(`http://localhost:8000/upload/${type}`, formData);
            setReport(response.data);
            onSuccess(response.data);
        } catch (error: any) {
            console.error("Upload failed", error);
            setReport({
                error: error.response?.data?.detail || "Server error: the file upload failed. Please ensure the backend server is restarted.",
                total_uploaded_rows: 0,
                clean_data_used: 0
            });
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="p-6 rounded-xl border border-border bg-card">
            <h3 className="text-lg font-semibold mb-4">{title}</h3>

            {!file ? (
                <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-border rounded-lg cursor-pointer hover:border-primary/50 bg-white/5 transition-all">
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 text-muted-foreground mb-2" />
                        <p className="text-sm text-muted-foreground">Click to upload or drag and drop</p>
                        <p className="text-xs text-muted-foreground/60 mt-1">CSV or XLSX</p>
                    </div>
                    <input type="file" className="hidden" onChange={handleFileChange} accept=".csv,.xlsx" />
                </label>
            ) : (
                <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-lg bg-white/5 border border-border">
                        <div className="flex items-center gap-3">
                            <FileText className="w-5 h-5 text-primary" />
                            <div>
                                <p className="text-sm font-medium truncate max-w-[200px]">{file.name}</p>
                                <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(2)} KB</p>
                            </div>
                        </div>
                        <button onClick={() => { setFile(null); setReport(null); }} className="text-muted-foreground hover:text-rose-500 transition-colors">
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    <AnimatePresence>
                        {report && (
                            <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                className={cn(
                                    "p-3 rounded-lg border",
                                    report.error
                                        ? "bg-red-500/10 border-red-500/20 text-red-600"
                                        : "bg-emerald-500/10 border-emerald-500/20 text-emerald-500"
                                )}
                            >
                                <div className="flex items-center gap-2 mb-2">
                                    {report.error ? <AlertCircle className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                                    <p className="text-xs font-semibold uppercase tracking-wider">
                                        {report.error ? "Upload Error" : "Quality Report"}
                                    </p>
                                </div>

                                {report.error ? (
                                    <p className="text-[11px] font-medium">{report.error}</p>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                                        <div>Total Rows: {report.total_uploaded_rows}</div>
                                        <div>Clean Data: {report.clean_data_used}</div>
                                        {report.test_leads_removed > 0 && <div>Test Leads: {report.test_leads_removed}</div>}
                                        {report.duplicates_removed > 0 && <div>Duplicates: {report.duplicates_removed}</div>}
                                        {report.invalid_records > 0 && <div>Invalid: {report.invalid_records}</div>}
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>

                    <button
                        onClick={handleUpload}
                        disabled={uploading || (report && !report.error)}
                        className={cn(
                            "w-full py-2.5 rounded-lg text-sm font-medium transition-all active:scale-[0.98]",
                            uploading ? "bg-muted text-muted-foreground cursor-not-allowed" :
                                (report && !report.error) ? "bg-emerald-500/20 text-emerald-500 cursor-default" :
                                    (report && report.error) ? "bg-red-500 text-white hover:bg-red-600" :
                                        "bg-primary text-primary-foreground hover:bg-primary/90 shadow-md"
                        )}
                    >
                        {uploading ? "Processing..." :
                            (report && !report.error) ? "Processed Successfully" :
                                (report && report.error) ? "Retry Upload" :
                                    "Analyze Report"}
                    </button>
                </div>
            )}
        </div>
    );
}
