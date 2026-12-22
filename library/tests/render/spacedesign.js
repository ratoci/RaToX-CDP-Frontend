module.exports={program:'spacedesign',generator:true,textSet:true,textSetFirst:1,list:[
 {name:'STOM',mode:1,parameters:{start:1,end:3,pos:0},fileCount:2},
 {name:'MTOS',mode:2,parameters:{start:1,end:3,pos:0},fileCount:2},
 {name:'ROTATE filter control',mode:3,fileCount:3},
 {name:'ROTATE no filter',mode:3,parameters:{filter:0},fileCount:2},
 {name:'ROTATE width curve',mode:3,automation:{width:{mode:'curve',points:[[0,.4],[6,.9]]}},fileCount:3},
 {name:'reversed times',mode:1,parameters:{start:5,end:3},problem:/End time/},
 {name:'edge out of order',mode:3,preset:{edges:'2\n1\n'},problem:/Edge times/}
]};
