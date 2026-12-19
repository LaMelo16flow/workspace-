/* Standalone AI bridge. API keys remain in Electron's main process. */
(() => {
  const bridge = window.workplaceAI;
  if (!bridge) return;
  const providers = ['anthropic', 'tripo', 'elevenlabs'];
  const $ = id => document.getElementById(id);
  const msg = (id, text, bad=false) => { const el=$(id); if(el){el.textContent=text;el.hidden=!text;el.classList.toggle('bad',bad);} };
  window.workplaceAISettings = {
    open: async () => {
      const d=$('ai-settings'); if(!d)return;
      const s=await bridge.status().catch(()=>({}));
      for(const p of providers){const e=$('key-'+p);if(e)e.value='';const state=$('status-'+p);if(state)state.textContent=s[p]?'Key saved securely on this device':'Not configured';}
      d.showModal();
    }
  };
  const toBase64 = blob => new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result).split(',')[1]);r.onerror=reject;r.readAsDataURL(blob)});
  async function anthropic(messages, options={}) {
    const single=typeof messages==='string';
    const system=!single&&messages[0]?.role==='user'&&messages[0]?.content?.startsWith('You are')?messages[0].content:undefined;
    const history=single?[{role:'user',content:messages}]:messages.slice(system?1:0).map(m=>({role:m.role==='assistant'?'assistant':'user',content:m.content}));
    if(options.images?.length){
      const b=await toBase64(options.images[0]);
      history.push({role:'user',content:[{type:'image',source:{type:'base64',media_type:options.images[0].type||'image/png',data:b}},{type:'text',text:single?messages:'Review the supplied image.'}]});
    }
    const toolDefs=(options.tools||[]).map(t=>({name:t.name,description:t.description,input_schema:t.inputSchema}));
    let text='',round=0;
    while(round++<8){
      if(options.signal?.aborted)throw Object.assign(new Error('Cancelled'),{code:'cancelled'});
      const body={model:'claude-sonnet-4-20250514',max_tokens:1800,messages:history,...(system?{system}:{}),...(toolDefs.length?{tools:toolDefs}:{})};
      const r=await bridge.request('anthropic','/v1/messages',{method:'POST',body});
      if(!r.ok)throw new Error(r.error||'Anthropic request failed ('+r.status+').');
      const blocks=r.data.content||[];
      text=blocks.filter(x=>x.type==='text').map(x=>x.text).join('');
      if(options.onText)options.onText({text});
      const calls=blocks.filter(x=>x.type==='tool_use');
      if(!calls.length)return {text,truncated:r.data.stop_reason==='max_tokens'};
      history.push({role:'assistant',content:blocks});
      const results=[];
      for(const call of calls){
        const tool=(options.tools||[]).find(t=>t.name===call.name);
        let result;
        try{if(!tool)throw new Error('Tool is not available.');result=await tool.execute(call.input||{})}
        catch(e){result={error:e.message||'Tool failed'};}
        results.push({type:'tool_result',tool_use_id:call.id,content:JSON.stringify(result)});
      }
      history.push({role:'user',content:results});
    }
    return {text:text+'\n\nI stopped after several tool steps to avoid an endless loop.',truncated:true};
  }
  const ai=(messages,options)=>anthropic(messages,options);
  ai.limits=async()=>({images:true,tools:true});
  window.workplaceStandaloneAI=ai;
  window.workplaceProviderTest=async provider=>{
    if(provider==='anthropic')return bridge.request('anthropic','/v1/messages',{method:'POST',body:{model:'claude-sonnet-4-20250514',max_tokens:16,messages:[{role:'user',content:'Reply OK.'}]}});
    if(provider==='elevenlabs')return bridge.request('elevenlabs','/v1/user',{method:'GET'});
    if(provider==='tripo')return bridge.request('tripo','/v2/openapi/user/balance',{method:'GET'});
  };
  document.addEventListener('DOMContentLoaded',()=>{
    const b=$('settings');if(b)b.addEventListener('click',()=>window.workplaceAISettings.open());
    const d=$('ai-settings');if(!d)return;
    $('ai-settings-close')?.addEventListener('click',()=>d.close());
    for(const p of providers){
      $('save-'+p)?.addEventListener('click',async()=>{
        const input=$('key-'+p),value=input?.value.trim();if(!value)return msg('settings-msg','Paste the '+p+' API key first.',true);
        try{await bridge.saveKey(p,value);input.value='';$('status-'+p).textContent='Key saved securely on this device';msg('settings-msg',p+' key saved.');}
        catch(e){msg('settings-msg',e.message,true);}
      });
      $('test-'+p)?.addEventListener('click',async()=>{
        msg('settings-msg','Testing '+p+'…');
        try{const r=await window.workplaceProviderTest(p);if(!r.ok)throw new Error(r.error||'HTTP '+r.status);msg('settings-msg',p+' connection works.');}
        catch(e){msg('settings-msg',p+' test failed: '+e.message,true);}
      });
      $('remove-'+p)?.addEventListener('click',async()=>{await bridge.removeKey(p);$('status-'+p).textContent='Not configured';msg('settings-msg',p+' key removed.');});
    }
  });
})();
