def sub(v,prs):
  f=f'v-{v}/guideflow-app.html';s=open(f).read()
  for a,b in prs:
    assert s.count(a)>=1,(v,a);s=s.replace(a,b)
  open(f,'w').write(s)
D=[('setTimeout(initCharts,80);setTimeout(animateBars,200)','initCharts();animateBars()'),('setTimeout(initCharts,80);else','initCharts();else'),
('requestAnimationFrame(function(){setTimeout(function(){el.style.width=target},100)})','el.offsetWidth;el.style.width=target'),
('setTimeout(()=>{ loadBTKFeed(); buildDeadlineSection(); buildRotationCharts(); }, 100);','loadBTKFeed(); buildDeadlineSection(); buildRotationCharts();'),('setTimeout(buildDeadlineSection, 100);','buildDeadlineSection();')]
C=[('function drawCaseCharts(){\n','function drawCaseCharts(){\nChart.defaults.animation=false;\n'),(",animation:{animateRotate:true,duration:900}",''),("function drawRotationCharts(){\n","function drawRotationCharts(){\nChart.defaults.animation=false;\n"),(",animation:{animateRotate:true,duration:900,easing:'easeOutQuart'}",'')]
B=[('setTimeout(animateBars,200);','')]
sub('nodelay',D);sub('chart0',C);sub('nobars',B);sub('both',[D[1],('setTimeout(initCharts,80);setTimeout(animateBars,200)','initCharts()')]+D[3:]+C)
