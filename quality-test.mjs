import {assistant} from "./assistant.mjs";
import {largeFile,verify} from "./model.mjs";
import assert from "node:assert/strict";
await verify(largeFile);
const service=assistant("cache/quality-test");
for (const large of [true,false]) {
 const parts=[];
 const {answer}=await service.handle({action:"ask",prompt:"What does RAM do? Give a one sentence explanation.",large},
 {signal:AbortSignal.timeout(200000),send:part=>parts.push(part)});
 assert.ok(answer.trim().length>14);
 assert.ok(parts.length);
 console.log(large?"1.5B":"0.5B",parts.length,"chunks",answer.slice(0,140));
}
