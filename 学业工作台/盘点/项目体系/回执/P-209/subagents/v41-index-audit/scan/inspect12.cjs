const fs=require("fs");
const H="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/";
const J=p=>JSON.parse(fs.readFileSync(H+p,"utf8"));
const c5=J("v4/channels/content-resource/channel.json");
const au=c5.summary.audits;
console.log("res keys:",Object.keys(au.resourceSection));
const r=au.resourceSection;
console.log("wrongSectionCount=",r.wrongSectionCount,"wrongSection.len=",Array.isArray(r.wrongSection)?r.wrongSection.length:typeof r.wrongSection);
console.log("noTitleMatch=",r.noTitleMatch,"ambiguousTitleCount=",r.ambiguousTitleCount,"amb.len=",r.ambiguousTitle.length,"matched=",r.matchedByTitle);
console.log("reg keys:",Object.keys(au.typesRegistry));
const g=au.typesRegistry;
console.log("registeredCount=",g.registeredCount,"missingCount=",g.missingCount,"mapSectionCount=",g.mapSectionCount,"missingInTypes.len=",g.missingInTypes.length,"sum=",g.registeredCount+g.missingCount);
console.log("labs keys:",Object.keys(au.sectionLabs));
const l=au.sectionLabs;
console.log("links=",l.links,"unbound.len=",l.unboundUnits.length,"unindexed.len=",l.unindexedSecIds.length);
console.log("unassigned keys:",Object.keys(au.unassigned));
// v1 snapshot location
const v1=J("v1/data/数据互通索引.json");
function findKey(o,key,path){if(o&&typeof o==="object"){if(key in o)console.log("FOUND",path+"."+key,"=",JSON.stringify(o[key]).slice(0,400));for(const [k,v] of Object.entries(o)){if(typeof v==="object")findKey(v,key,path+"."+k);}}}
findKey(v1,"knownSnapshot","$");
// drafts on disk
const dir="E:/高中系统工程/学业工作台/盘点/项目体系/回执/P-209/互通/v4/drafts";
console.log("drafts dirs:",fs.readdirSync(dir,{withFileTypes:true}).filter(d=>d.isDirectory()).map(d=>{const dp=dir+"/"+d.name;return d.name+":"+["draft.json","check.mjs","README.md"].map(f=>fs.existsSync(dp+"/"+f)?"Y":"N").join("");}).join(" | "));
// content-resource builder imports?
const b=fs.readFileSync(H+"v4/channels/content-resource/build-channel.mjs","utf8");
console.log("c5 builder imports lib:",/interop-v4/.test(b), "has own sha256:",/const sha256/.test(b), "has own ROOT:",/const ROOT/.test(b));
const b0=fs.readFileSync(H+"v4/channels/proposal-adoption/build-channel.mjs","utf8");
console.log("c0 builder imports lib:",/interop-v4/.test(b0), "has own sha256:",/const sha256/.test(b0), "has own ROOT:",/const ROOT/.test(b0));
