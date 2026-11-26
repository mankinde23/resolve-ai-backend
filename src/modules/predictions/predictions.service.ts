// import { predictTicket } from "../../services/ml-client.service.js";

// export async function classifyTicket(text: string) {
//   return predictTicket(text);
// }
import { predictTicket } from "../../services/ml-client.service.js";

export function classifyTicket(text: string, requestId?: string) {
  return predictTicket(text, requestId);
}