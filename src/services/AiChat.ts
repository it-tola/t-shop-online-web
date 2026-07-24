import { api } from "./api";
import type { IAiChatMessageRequest, IAiChatMessageResponse } from "../types/AiChat";
import type { SingleResponse } from "../types/auth";

export async function sendMeesageToAiChat(iAiMessageRequest:IAiChatMessageRequest):Promise<SingleResponse<IAiChatMessageResponse>>{
    return  await api<SingleResponse<IAiChatMessageResponse>>("/chat/ai",{
        method:"POST",
        body:JSON.stringify(iAiMessageRequest)
    });
}