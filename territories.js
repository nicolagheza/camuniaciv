// Integer vertex coordinates give adjacent hexes identical endpoints.
function buildTerritories(towns, sourcePaths, context, grid, radius, rowOffset, colOffset) {
 const pitch = Math.sqrt(3)*radius;
 const owners = new Map(), paths = new Map(), outlines = new Map(), sizes = new Map();
 const valley = new Path2D();
 const corners = [[0,-2],[1,-1],[1,1],[0,2],[-1,1],[-1,-1]];
 for (const town of towns) {
  const vertices = town.rings.flat();
  const xs = vertices.map(p=>p[0]), ys=vertices.map(p=>p[1]);
  const minCol=Math.floor(Math.min(...xs)/pitch)-1, maxCol=Math.ceil(Math.max(...xs)/pitch);
  const minRow=Math.floor(Math.min(...ys)/(1.5*radius)), maxRow=Math.ceil(Math.max(...ys)/(1.5*radius));
  const edges=new Map();
  let count=0;
  for(let row=minRow;row<=maxRow;row++)for(let col=minCol;col<=maxCol;col++){
   const u=2*col+Math.abs(row%2), v=3*row, key=row+','+col;
   if(grid[row+rowOffset]?.[col+colOffset]==null || owners.has(key))continue;
   if(!context.isPointInPath(sourcePaths.get(town),u*pitch/2,v*radius/2))continue;
   owners.set(key,town);count++;
   const points=corners.map(([du,dv])=>[u+du,v+dv].join(','));
   points.forEach((from,i)=>{
    const to=points[(i+1)%6];
    if(!edges.delete(to+';'+from))edges.set(from+';'+to,[from,to]);
   });
  }
  // Shared edges have cancelled. The remaining directed edges form closed rings,
  // including enclaves and disconnected parts, with their original winding.
  const next=new Map(edges.values()), loops=[];
  while(next.size){
   const start=next.keys().next().value;let vertex=start;
   const loop=[];
   do{
    const [u,v]=vertex.split(',').map(Number);
    loop.push([u*pitch/2,v*radius/2]);
    const end=next.get(vertex);next.delete(vertex);vertex=end;
   }while(vertex!==start);
   loops.push('M'+loop.map(p=>p.join(' ')).join('L')+'Z');
  }
  const outline=loops.join(' '), path=new Path2D(outline);
  sizes.set(town,count);paths.set(town,path);outlines.set(town,outline);valley.addPath(path);
 }
 return {owners,paths,outlines,sizes,valley};
}
