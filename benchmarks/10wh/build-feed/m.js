const L=require('../hunt-background/lib'),fs=require('fs');
exports.L=L;
exports.start=(v,o)=>L.start({...o,html:h=>{const m=h.match(/'http:\/\/127\.0\.0\.6:\d+\/get\?url='/)[0];const f=process.env.DIR||__dirname;const s=fs.readFileSync(f+'/'+v+'.html','utf8');if(!s.includes("'https://api.allorigins.win/get?url='"))throw 1;return s.replace("'https://api.allorigins.win/get?url='",m)}});
exports.login=async(p,{service='Hepatobiliary'}={})=>{await p.fill('#login-email','a@arizona.edu');await p.click('#login-submit-btn');await p.waitForSelector('#confirm-view.active');await p.dblclick('#confirm-view');
 await p.evaluate(s=>{onbNext();onbNext();document.getElementById('onb-service').value=s;onbNext();onbNext();completeOnboarding()},service)};
