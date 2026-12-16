import { z } from "zod";
import { defaultSimulation,simulationSchema } from "./schema";
export const importSchema=z.array(z.object({legacyId:z.string().min(1).max(200),name:z.string().trim().min(1).max(100),input:simulationSchema}).strict()).min(1).max(1000).refine(rows=>new Set(rows.map(x=>x.legacyId)).size===rows.length,"El respaldo contiene identificadores repetidos.");
export function readLegacySimulations(raw:unknown){
 const integral=z.object({format:z.literal("hora-clara-integral"),version:z.literal(1),base:z.unknown()}).safeParse(raw);
 const source=integral.success?integral.data.base:raw;
 const base=z.object({version:z.literal(1),scenarios:z.array(z.object({id:z.string(),name:z.string(),sim:z.record(z.string(),z.unknown())})).max(1000)}).parse(source);
 return importSchema.parse(base.scenarios.map(row=>({legacyId:row.id,name:row.name,input:{...defaultSimulation,...row.sim}})));
}
