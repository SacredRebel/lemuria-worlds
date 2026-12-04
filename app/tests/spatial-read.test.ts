import {describe,it,expect} from "vitest";
import full from "../src/game/data/spatial-concept-graph.v1.json";
import {createLocalConceptAdapter,validateConceptGraph,pilotGraph,exportPilotJson} from "../src/game/spatial-read";
describe("public concept spatial contract",()=>{
 it("validates full graph and six-entity pilot roundtrip",()=>{expect(validateConceptGraph(full).entities).toHaveLength(35);expect(validateConceptGraph(full).relationships).toHaveLength(48);const p=pilotGraph();expect(p.entities).toHaveLength(6);expect(p.relationships).toHaveLength(5);expect(validateConceptGraph(JSON.parse(exportPilotJson()))).toEqual(p)});
 it("queries related entities without provider access",async()=>{const a=createLocalConceptAdapter(pilotGraph());expect(a.mode).toBe("local_concept");expect((await a.getRelated("program:habitat")).map(e=>e.type)).toEqual(["mission_reference","mission_reference","mission_reference"]);expect(await a.getRelated("missing")).toEqual([])});
 it("rejects dangling and wrong-type relationships",()=>{const p=structuredClone(pilotGraph());p.relationships[0].to="missing";expect(()=>validateConceptGraph(p)).toThrow();const q=structuredClone(pilotGraph());q.relationships[0].to="program:habitat";expect(()=>validateConceptGraph(q)).toThrow()});
 it("rejects duplicate IDs and edges",()=>{const p=structuredClone(pilotGraph());p.entities.push(p.entities[0]);expect(()=>validateConceptGraph(p)).toThrow();const q=structuredClone(pilotGraph());q.relationships.push(q.relationships[0]);expect(()=>validateConceptGraph(q)).toThrow()});
 it("rejects location and unapproved fields",()=>{const p=structuredClone(pilotGraph());Object.assign(p.entities[0],{geometry:{type:"Point",coordinates:[0,0]}});expect(()=>validateConceptGraph(p)).toThrow();const q=structuredClone(pilotGraph());Object.assign(q.entities[0],{email:"fixture@example.invalid"});expect(()=>validateConceptGraph(q)).toThrow()});
 it("does not let callers mutate subsequent reads",async()=>{const a=createLocalConceptAdapter(pilotGraph());const p=await a.getGraph();p.entities.pop();expect((await a.getGraph()).entities).toHaveLength(6)});
});
