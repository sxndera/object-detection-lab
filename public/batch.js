"use strict";
(() => {
  const section = document.createElement('section');
  section.className = 'tools'; section.style.marginTop = '24px';
  section.innerHTML = `<h2>Batch detection</h2><p class="small">Uses the detector and confidence threshold selected above. Up to 10 images, 20 MB each.</p><label for="batch-files">Select multiple images</label><input id="batch-files" type="file" multiple accept="image/jpeg,image/png,image/webp"><p><button class="primary" id="batch-run" disabled>Detect All Images</button></p><progress id="batch-progress" value="0" max="1" style="width:100%"></progress><p id="batch-status" role="status">Choose images to begin.</p><div id="batch-results" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:12px"></div>`;
  document.querySelector('main footer').before(section);
  const files = $('batch-files'), run = $('batch-run'), status = $('batch-status'), results = $('batch-results'), progress = $('batch-progress');
  let running = false;
  const sync = () => { files.disabled = busy; run.disabled = busy || !models.length || !files.files.length; };
  const observer = new MutationObserver(sync);
  observer.observe(controls,{attributes:true,attributeFilter:['disabled']});
  files.addEventListener('change',()=>{results.replaceChildren();progress.value=0;status.textContent=files.files.length+' images selected.';sync();});
  run.addEventListener('click',async()=>{
    if(busy || running || !models.length) return;
    const queue = Array.from(files.files);
    if(!queue.length || queue.length>10){status.textContent='Select 1 to 10 images.';return;}
    running = busy = true; ++imageTicket; lock(); sync();
    const selection = controls.value==='*'?models:models.filter(m=>m.id===controls.value);
    const threshold = Number($('confidence').value)/100;
    const sessions=[]; let processed=0, failed=0, total=0;
    const batchId = (globalThis.crypto && crypto.randomUUID) ? crypto.randomUUID() : null;
    LabExport.clear("batch"); results.replaceChildren();progress.max=queue.length;progress.value=0;
    try {
      status.textContent='Loading models...';
      for(const model of selection) sessions.push({model,session:await Detector.open(model)});
      for(const [i,file] of queue.entries()){
        status.textContent=`Processing ${i+1} of ${queue.length}: ${file.name}`;
        const card=document.createElement('article');card.className='model-card';
        const heading=document.createElement('h3');heading.textContent=file.name;heading.style.overflowWrap='anywhere';card.append(heading);results.append(card);
        let url;
        try{
          if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw new Error('Unsupported image or file exceeds 20 MB.');
          url=URL.createObjectURL(file);const image=new Image();image.src=url;await image.decode();
          const boxes=[];let ms=0;const began=performance.now();
          for(const {model,session} of sessions){const r=await Detector.runFrame(image,model,threshold,session);boxes.push(...r.boxes);ms+=r.inferenceMs;}
          const canvas=document.createElement('canvas');const scale=Math.min(1,1000/Math.max(image.naturalWidth,image.naturalHeight));canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));canvas.style.width='100%';canvas.style.height='auto';
          const ctx=canvas.getContext('2d');ctx.drawImage(image,0,0,canvas.width,canvas.height);const sx=canvas.width/image.naturalWidth,sy=canvas.height/image.naturalHeight;const font=Math.max(14,Math.round(canvas.width/35));ctx.font=`bold ${font}px sans-serif`;ctx.lineWidth=3;
          for(const b of boxes){const x=b.left*sx,y=b.top*sy;const label=b.label.replaceAll('_',' ')+' '+Math.round(b.score*100)+'%';ctx.strokeStyle=color(b.label);ctx.strokeRect(x,y,(b.right-b.left)*sx,(b.bottom-b.top)*sy);const w=ctx.measureText(label).width+8;const tx=Math.max(0,Math.min(x,canvas.width-w)),ty=Math.max(0,y-font-5);ctx.fillStyle=color(b.label);ctx.fillRect(tx,ty,w,font+5);ctx.fillStyle='#132c25';ctx.fillText(label,tx+4,ty+font);}
          card.append(canvas);const detail=document.createElement('p');detail.textContent=`${boxes.length} objects | ONNX inference: ${ms.toFixed(1)} ms | Processing: ${(performance.now()-began).toFixed(0)} ms`;card.append(detail);
          const list=document.createElement('ul');for(const b of boxes){const li=document.createElement('li');li.textContent=b.label.replaceAll('_',' ')+' - '+Math.round(b.score*100)+'%';list.append(li);}if(boxes.length)card.append(list);else{const p=document.createElement('p');p.textContent='No objects met this threshold.';card.append(p);}
          const processingMs = performance.now()-began;
          LabExport.add("batch", file.name, selection, threshold, boxes, ms, processingMs, canvas);
          if (globalThis.LabDB) await globalThis.LabDB.record({sourceType:"batch", filename:file.name, models:selection, threshold, boxes, inferenceMs:ms, processingMs, batchId});
          processed++;total+=boxes.length;
        }catch(e){failed++;const p=document.createElement('p');p.textContent='Failed: '+e.message;card.append(p);}finally{if(url)URL.revokeObjectURL(url);progress.value=i+1;}
      }
      status.textContent=`Batch complete: ${processed}/${queue.length} processed, ${failed} failed, ${total} objects detected.`;
    }catch(e){status.textContent='Batch failed: '+e.message;}finally{await Promise.allSettled(sessions.map(({session})=>session.release()));running=busy=false;lock();sync();}
  });
  sync();
})();