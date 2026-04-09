"use client";

import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

interface StatCardProps {
    title: string;
    value: string | number;
    change?: string;
    trend?: "up" | "down";
    icon?: React.ReactNode;
    className?: string;
}

export function StatCard({ title, value, change, trend, icon, className }: StatCardProps) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className={cn("p-6 rounded-xl border border-border bg-card hover:border-primary/50 transition-colors group", className)}
        >
            <div className="flex justify-between items-start mb-4">
                <p className="text-sm font-medium text-muted-foreground">{title}</p>
                {icon && <div className="text-muted-foreground group-hover:text-primary transition-colors">{icon}</div>}
            </div>
            <div className="flex items-end justify-between">
                <div>
                    <h3 className="text-2xl font-bold tracking-tight">{value}</h3>
                    {change && (
                        <p className={cn("text-xs font-medium mt-1", trend === "up" ? "text-emerald-500" : "text-rose-500")}>
                            {trend === "up" ? "↑" : "↓"} {change}
                        </p>
                    )}
                </div>
            </div>
        </motion.div>
    );
}
