import { defineStore } from "pinia";
import type {
  DeliverySettingRequest,
  DeliverySettingResponse,
} from "../types/deliverySetting";
import * as DeliverySettingService from "../services/deliverySettingService";
export const useDeliverySettingStore = defineStore("delivery", {
  state: () => ({
    item: [] as DeliverySettingResponse[],
    isLoading: false,
  }),
  actions: {
    async getDeliveySettingStore() {
      this.isLoading = true;
      try {
        const response =
          await DeliverySettingService.getDeliverySettingService();
        this.item = Array.isArray(response?.data) ? response.data : [];
        return this.item;
      } catch (err) {
        console.error("Failed to fetch delivery settings:", err);
        this.item = [];
      } finally {
        this.isLoading = false;
      }
    },
    async getDeliveryMethodUserViewerStore() {
      this.isLoading = true;
      try {
        const response =
          await DeliverySettingService.getDeliveryMethodUserviewer();
        this.item = Array.isArray(response?.data) ? response.data : [];
        return this.item;
      } catch (err) {
        console.error("Failed to fetch user delivery methods:", err);
        this.item = [];
      } finally {
        this.isLoading = false;
      }
    },
    async updateStatusDeliveryMethodStore(id: string) {
      try {
        const response =
          await DeliverySettingService.updateStatusDekiveryMethod(id);
        return response;
      } catch (err) {
        console.error("Failed to update status:", err);
        throw err;
      }
    },
    async createDeliverySettingStore(request: DeliverySettingRequest) {
      try {
        const response =
          await DeliverySettingService.createdDeliverySettingService(request);
        await this.getDeliveySettingStore();
        return response;
      } catch (err) {
        console.error("Failed to create delivery setting:", err);
        throw err;
      }
    },
    async updateDeliverySettingStore(
      id: string,
      request: DeliverySettingRequest,
    ) {
      try {
        const response =
          await DeliverySettingService.updateDeliverySettingService(
            id,
            request,
          );
        await this.getDeliveySettingStore();
        return response;
      } catch (err) {
        console.error("Failed to update delivery setting:", err);
        throw err;
      }
    },
    async deleteDeliverySettingStore(id: string) {
      try {
        const response =
          await DeliverySettingService.deleteDeliverySettingService(id);
        await this.getDeliveySettingStore();
        return response;
      } catch (err) {
        console.error("Failed to delete delivery setting:", err);
        throw err;
      }
    },
  },
});
