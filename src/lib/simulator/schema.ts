import { z } from "zod";
const amount = z.number().finite().min(0).max(1e12);
const percent = z.number().finite().min(0).max(100);
export const simulationSchema = z.object({
 worked: z.number().finite().min(0).max(10000), billed: z.number().finite().min(0).max(10000),
 rate: amount, period: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
 qty: z.number().int().min(0).max(100000), unit: amount, extraCharge: amount, extraCost: amount,
 recharge: z.boolean(), deduct: z.boolean(), credit: z.boolean(), costVat: percent, vat: percent,
 retMode: z.enum(["none","professional","manual"]), retIsr: percent, retVat: percent,
 prevIncome: amount, prevDed: amount, prevPaid: amount, prevRet: amount, loss: amount, prevVat: amount,
 allPaid: z.boolean(), reserve: percent
}).strict().refine(s => s.billed <= s.worked, { message: "Las horas cobradas no pueden superar las reales.", path: ["billed"] });
export type SimulationInput = z.infer<typeof simulationSchema>;
export const defaultSimulation: SimulationInput = {
 worked:20,billed:10,rate:350,period:"2026-12",qty:4,unit:168,extraCharge:0,extraCost:0,
 recharge:true,deduct:true,credit:true,costVat:16,vat:16,retMode:"none",retIsr:10,retVat:66.666667,
 prevIncome:0,prevDed:0,prevPaid:0,prevRet:0,loss:0,prevVat:0,allPaid:true,reserve:30
};
export type SavedSimulation = { id: string; name: string; input: SimulationInput; revision: number };
