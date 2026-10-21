import { defineStore } from "pinia";
import type { CategorysaleReport } from "../types/category";
import * as categorySaleReport from "../services/categoryService";

export const useCategorySaleReportStore = defineStore("categorySaleReport", {
    state: () => ({
        categorySaleReport: [] as CategorysaleReport[],
        loading: false,
        error: null as string | null,
    }),
    actions: {
        async loadCategorySaleReport() {
            try {
                this.loading = true;
                this.error = null;
                const data = await categorySaleReport.categorySaleReport();
                this.categorySaleReport = data.data || [];
            } catch (err) {
                console.error("loadCategorySaleReport failed", err);
                this.error = "Failed to load category sale report";
            } finally {
                this.loading = false;
            }
        },
    },
});