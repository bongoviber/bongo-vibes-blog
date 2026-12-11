(function(){
  'use strict';
  function makePlayer(raw){
    var host=document.getElementById('journeyVideoPlayer');
    if(!host||!raw)return;
    var url;try{url=new URL(raw,window.location.href);}catch(e){return;}
    if(!/^https?:$/.test(url.protocol))return;
    var yt='',frame;
    if(url.hostname==='youtu.be')yt=url.pathname.split('/').filter(Boolean)[0]||'';
    if(/(^|\.)youtube\.com$/i.test(url.hostname))yt=url.searchParams.get('v')||(url.pathname.match(/\/(?:embed|shorts)\/([^/?]+)/)||[])[1]||'';
    if(yt&&/^[A-Za-z0-9_-]{6,20}$/.test(yt)){frame=document.createElement('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(yt);frame.title='Bongo Vibes Christmas journey video';frame.loading='lazy';frame.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';frame.allowFullscreen=true;}
    else if(/(^|\.)vimeo\.com$/i.test(url.hostname)){var vm=url.pathname.match(/\/(\d+)/);if(!vm)return;frame=document.createElement('iframe');frame.src='https://player.vimeo.com/video/'+vm[1];frame.title='Bongo Vibes Christmas journey video';frame.loading='lazy';frame.allow='autoplay; fullscreen; picture-in-picture';frame.allowFullscreen=true;}
    else if(/\.(mp4|webm|mov)($|[?#])/i.test(url.href)){frame=document.createElement('video');frame.controls=true;frame.playsInline=true;frame.preload='metadata';var source=document.createElement('source');source.src=url.href;frame.appendChild(source);frame.appendChild(document.createTextNode('Your browser does not support HTML5 video.'));}
    else return;
    host.replaceChildren(frame);
  }
  function init(){
    makePlayer(window.CHRISTMAS_JOURNEY_VIDEO_URL||'');
    var picker=document.getElementById('journeyLocalVideo');
    if(picker)picker.addEventListener('change',function(){
      var file=picker.files&&picker.files[0];if(!file)return;
      if(!file.type.startsWith('video/')){alert('Please choose a video file.');picker.value='';return;}
      var host=document.getElementById('journeyVideoPlayer');if(!host)return;
      if(window.__christmasLocalVideoUrl)URL.revokeObjectURL(window.__christmasLocalVideoUrl);
      window.__christmasLocalVideoUrl=URL.createObjectURL(file);
      var video=document.createElement('video');video.controls=true;video.playsInline=true;video.preload='metadata';video.src=window.__christmasLocalVideoUrl;host.replaceChildren(video);
    });
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})();
