import { defineStore } from "pinia"
import type { AuditLog, PageResponse } from "../types/AuditLog";
import { getAuditLogs } from "../services/audirLogService"; // Update to your actual API import path

export const useAuditLogStore = defineStore("auditLog", {
    state: () => ({
        auditLogs: [] as AuditLog[],
        loading: false,
        error: null as string | null,
        currentPage: 0,
        totalPages: 0,
        totalElements: 0,
        hasNext: false,
        hasPrevious: false,
        pageSize: 10,
    }),

    actions: {
        async fetchAuditLogs(page = 0) {
            this.loading = true;
            this.error = null;
            
            try {
                // Pass the page argument to your updated service
                const response: PageResponse<AuditLog> = await getAuditLogs(page, this.pageSize);
                
                if (response.success) {
                    this.auditLogs = response.content;
                    this.currentPage = response.number;
                    this.totalPages = response.totalPage;
                    this.totalElements = response.totalElements;
                    this.hasNext = response.hasNext;
                    this.hasPrevious = response.hasPrevious;
                } else {
                    this.error = response.message || "Failed to retrieve audit logs.";
                }
            } catch (err: any) {
                this.error = err.message || "An unexpected error occurred while fetching audit logs.";
            } finally {
                this.loading = false;
            }
        },

        nextPage() {
            if (this.hasNext) {
                this.fetchAuditLogs(this.currentPage + 1);
            }
        },

        prevPage() {
            if (this.hasPrevious) {
                this.fetchAuditLogs(this.currentPage - 1);
            }
        }
    },
});