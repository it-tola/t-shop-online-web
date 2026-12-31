import { defineStore } from "pinia";
import type { ColourRequest, ColourResponse } from "../types/colours";
import * as ColourService from "../services/colourService";

export const useColourStore = defineStore("colour", {
  state: () => ({
    colourResponse: [] as ColourResponse[],
  }),

  actions: {
    async getColourStore() {
      try {
        const response = await ColourService.retrievedColour();
        this.colourResponse = response?.data ?? [];
      } catch (error) {
        console.error("Error fetching colour data:", error);
        throw error;
      }
    },

    // The mutating actions return the API response so the page can show response.message.
    // The page calls getColourStore() afterwards to refresh the list.
    async createColour(request: ColourRequest) {
      return await ColourService.createColour(request);
    },

    async updateColour(id: ColourResponse["id"], request: ColourRequest) {
      return await ColourService.updateColour(id, request);
    },

    async deleteColour(id: ColourResponse["id"]) {
      return await ColourService.deleteColour(id);
    },

    async toggleColour(id: ColourResponse["id"]) {
      return await ColourService.toggleColour(id);
    },
  },
});
