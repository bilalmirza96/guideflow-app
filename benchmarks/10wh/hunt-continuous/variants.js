const fs=require('fs');const css=c=>h=>h.replace('</head>',`<style>${c}</style></head>`);
module.exports={asis:null,nograin:css('body::before{display:none!important}'),size200:css('body::before{background-size:200px 200px!important}'),
png:css(`body::before{background-image:url(data:image/png;base64,${fs.readFileSync(__dirname+'/../hunt-rendering/grain.b64','utf8').trim()})!important;background-size:200px 200px!important}`),
nogrid:css('body::after{display:none!important}'),noblur:css('nav{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}'),nozoom:css('body{zoom:1!important}')};
