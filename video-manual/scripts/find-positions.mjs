const adj = {0:[1,5,6],1:[0,2,6],2:[1,3,6,7,8],3:[2,4,8],4:[3,8,9],5:[0,6,10],6:[0,1,2,5,7,10,11,12],7:[2,6,8,12],8:[2,3,4,7,9,12,13,14],9:[4,8,14],10:[5,6,11,15,16],11:[6,10,12,16],12:[6,7,8,11,13,16,17,18],13:[8,12,14,18],14:[8,9,13,18,19],15:[10,16,20],16:[10,11,12,15,17,20,21,22],17:[12,16,18,22],18:[12,13,14,17,19,22,23,24],19:[14,18,24],20:[15,16,21],21:[16,20,22],22:[16,17,18,21,23],23:[18,22,24],24:[18,19,23]};
const paths = {}; for (const s in adj) { paths[s] = []; const r=Math.floor(s/5), c=s%5; for (const o of adj[s]) { const lr=2*Math.floor(o/5)-r, lc=2*(o%5)-c; if(lr<0||lr>4||lc<0||lc>4) continue; const to=lr*5+lc; if (adj[o].includes(to)) paths[s].push([o,to]); } }
const caps = b => b.flatMap((p,i)=>p==='T'?paths[i].filter(([o,t])=>b[o]==='G'&&!b[t]).map(([o,t])=>({from:i,over:o,to:t})):[]);
const moves = (b,kind) => b.flatMap((p,i)=>p===kind?adj[i].filter(t=>!b[t]).map(t=>({from:i,to:t})):[]);
const mv = (b,m) => { const n=b.slice(); n[m.to]=n[m.from]; n[m.from]=null; return n; };
const central = n => { const r=Math.floor(n/5), c=n%5; return r>0&&r<4&&c>0&&c<4; };
const mode = process.argv[2];
let best=null;
for (let it=0; it<400000 && !best; it++) {
  const ids=[...Array(25).keys()].sort(()=>Math.random()-0.5);
  const b=Array(25).fill(null); ids.slice(0,4).forEach(i=>b[i]='T'); ids.slice(4,22).forEach(i=>b[i]='G'); // 18 goats, 3 empty
  if (caps(b).length) continue;
  for (const m1 of moves(b,'G')) { const b1=mv(b,m1); if (caps(b1).length) continue;
    for (const m2 of moves(b1,'T')) { const b2=mv(b1,m2); const c=caps(b2); if (c.length!==1) continue;
      const E=c[0].to; if (!central(c[0].over)) continue;
      for (const m3 of moves(b2,'G')) { if (m3.to!==E || m3.from===m1.to) continue; const b3=mv(b2,m3); if (caps(b3).length) continue; if (!moves(b3,'T').length) continue;
        best={b,m1,m2,threat:c[0],m3}; break; }
      if(best)break; }
    if(best)break; }
}
const show = b => [0,1,2,3,4].map(r=>b.slice(r*5,r*5+5).map(p=>p||'.').join(' ')).join('\n');
console.log(JSON.stringify({tigers:best.b.flatMap((p,i)=>p==='T'?[i]:[]),goats:best.b.flatMap((p,i)=>p==='G'?[i]:[]),m1:best.m1,m2:best.m2,threat:best.threat,m3:best.m3}));
console.log(show(best.b));
// trapped check for part 6 position: tigers at corners, goats everywhere except 7
const t6=Array(25).fill('G'); [0,4,20,24].forEach(i=>t6[i]='T'); t6[7]=null;
console.log('part6 trapped:', caps(t6).length===0 && moves(t6,'T').length===0);
