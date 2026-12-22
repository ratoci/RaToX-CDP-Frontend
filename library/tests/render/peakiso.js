module.exports={program:'peakiso',generator:true,textOutput:'/out.txt',list:[
 {name:'default peak isolation'}, {name:'minimum separating notch depth',parameters:{minnotch:.1}}, {name:'bad pair count',preset:{spectrum:'0 0\n'},problem:/at least two/},{name:'amplitude above one',preset:{spectrum:'0 0\n100 1.1\n'},problem:/out of range at pair 2/},{name:'unsorted input',preset:{spectrum:'100 0\n0 0\n'},problem:/increase strictly/}
]};
