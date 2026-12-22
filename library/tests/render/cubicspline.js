module.exports={program:'cubicspline',generator:true,textOutput:'/out.txt',list:[
 {name:'1024-point spline'}, {name:'preserve zero tail',parameters:{zeroTail:true}}, {name:'invalid point count',parameters:{points:1000},problem:/power of two/}, {name:'bad pair count',preset:{spectrum:'0 0\n'},problem:/at least two/},{name:'amplitude above one',preset:{spectrum:'0 0\n100 1.1\n'},problem:/out of range at pair 2/},{name:'unsorted input',preset:{spectrum:'100 0\n0 0\n'},problem:/increase strictly/}
]};
