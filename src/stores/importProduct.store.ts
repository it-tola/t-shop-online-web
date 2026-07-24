import { defineStore } from "pinia";
import type { ImportProductResponse } from "../types/importProduct";
import type { SingleResponse } from "../types/auth";
import * as ImportProductresponseService from "../services/importProductService"
import { getImportProduct } from "../services/importProductService";

export const useImportProductResponse = defineStore("importProductResponse",{
    state:() =>({
        importProductResponse :[] as ImportProductResponse[]
    }),
   actions:{
     async handleGetAllImportProductresponse(){
        const response = await ImportProductresponseService.getImportProduct();
        this.importProductResponse = response?response.data:[];
        // console.log(this.importProductResponse,"Data response")
    }
   }
})