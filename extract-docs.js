#!/usr/bin/env node
const fs=require("fs"),p=require("path");

const IN=process.argv[2]||"en-us/web/javascript";
const OUT=process.argv[3]||"codeblocks.json";

const BAD_FLAGS=["example-bad","example-invalid","example-error","js-nolint"];

const SKIP_PATTERNS=[/\/\*[\s\S]*?\*\// // unlisted constructor
    // memory
    ,/new ArrayBuffer\(2/
    ,/a lot of memory/,
    /\/\/ Never completes/, // infinite loops
    /debugger;/,
    /document\.body\.innerHTML = /,
    /#A5D9F3/, // just annoying

];

const walk=d=>fs.readdirSync(d,{withFileTypes:1}).flatMap(e=>
  e.isDirectory()?walk(p.join(d,e.name)):
  e.name.endsWith(".md")?[p.join(d,e.name)]:[]
);

const front=s=>{
  if(!s.startsWith("---"))return{};
  const e=s.indexOf("\n---",3); if(e<0)return{};
  return Object.fromEntries(
    s.slice(3,e).split("\n").map(l=>l.split(/:\s*/)).filter(a=>a.length>1)
  );
};
function fixCode(s=""){
    return s.split("\n").filter(line=>
        !(line.includes("// Error: ")||
        line.includes("// TypeError ")||
        line.includes("// TypeError:")
        )
    ).join("\n")

}
const blocks=s=>{
  return [...s.matchAll(/```([^\n]*)\n([\s\S]*?)```/g)]
    .filter(m=>{
      const meta=m[1].toLowerCase();

      if(!/^(js|javascript|mjs|cjs)\b/.test(meta)) return false;
      if(BAD_FLAGS.some(f=>meta.includes(f))) return false;
      if(SKIP_PATTERNS.some(rx=>rx.test(m[2]))) return false;
      return true;
    })
    .map(m=>({lang:m[1].split(/\s+/)[0],meta:m[1],
        code:fixCode(m[2].trim())
    }));
};

const titleCounts = Object.create(null);
function title(title){
      titleCounts[title] = (titleCounts[title] || 0) + 1;
        return `${title} ${titleCounts[title]}`;


}
const out=walk(IN).flatMap(f=>{
  const s=fs.readFileSync(f,"utf8"),fm=front(s);
  return blocks(s).map(b=>({
    file:f, slug:fm.slug||"", title:title(fm.title),
    lang:b.lang, code:b.code
  }));
});

const output = JSON.stringify(out,null,2)

fs.writeFileSync(OUT,output);
console.log(out.length,"codeblocks ->",OUT, `(${output.length} bytes)`);