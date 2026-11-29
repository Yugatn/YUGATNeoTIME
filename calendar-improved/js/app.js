window.__APB64=window.__APB64||[];
(function(){
  var b64=(window.__APB64||[]).join('');
  if(!b64){console.error('app chunks missing');return;}
  var bin=atob(b64), arr=new Uint8Array(bin.length);
  for(var i=0;i<bin.length;i++) arr[i]=bin.charCodeAt(i);
  var code=new TextDecoder().decode(arr);
  try{(0,eval)(code);}catch(e){console.error('app load',e);}
})();
