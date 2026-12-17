import { requireWorkspace } from "@/lib/access";
import { db } from "@/lib/db";
import { simulationSchema, defaultSimulation } from "@/lib/simulator/schema";
import Simulator from "../simulator";
export const dynamic="force-dynamic";
export default async function Page({params}:{params:Promise<{workspaceId:string}>}){
 const {workspaceId}=await params;const {user}=await requireWorkspace(workspaceId);
 const [workspace,simulations,draft,membershipCount]=await Promise.all([
  db.workspace.findUniqueOrThrow({where:{id:workspaceId},select:{name:true}}),
  db.simulation.findMany({where:{workspaceId},orderBy:{updatedAt:"desc"}}),
  db.simulationDraft.findUnique({where:{userId_workspaceId:{userId:user.id,workspaceId}}}),
  db.membership.count({where:{userId:user.id}})
 ]);
 return <Simulator workspaceId={workspaceId} workspaceName={workspace.name} superadmin={user.superadmin} canSwitch={membershipCount>1}
  initial={draft?simulationSchema.parse(draft.input):defaultSimulation} draftRevision={draft?.revision??0}
  saved={simulations.map(s=>({id:s.id,name:s.name,revision:s.revision,input:simulationSchema.parse(s.input)}))}/>;
}
