(()=>{
 const frame=document.getElementById('youtube-playlist');
 if(!frame)return;
 const list='PL0Qd5B_HKD1hE-VI7v4NdCJuuiZSvpw7G';
 const url=new URL(frame.src);url.searchParams.set('origin',location.origin);frame.src=url.href;
 let selected=false,timer=0,attempts=0;
 function selectLast(player){
   if(selected)return;
   let tracks;
   try{tracks=player.getPlaylist()}catch(e){return}
   if(tracks&&tracks.length){
     selected=true;clearInterval(timer);
     if(player.getPlaylistIndex()!==tracks.length-1){
       player.cuePlaylist({listType:'playlist',list,index:tracks.length-1,startSeconds:0});
     }
   }
 }
 window.onYouTubeIframeAPIReady=function(){
   new YT.Player(frame,{
     events:{
       onReady(e){
         selectLast(e.target);
         if(!selected)timer=setInterval(()=>{
           if(++attempts>40){clearInterval(timer);return}
           selectLast(e.target);
         },250);
       },
       onStateChange(e){
         if(e.data===YT.PlayerState.PLAYING){selected=true;clearInterval(timer)}
         else selectLast(e.target);
       }
     }
   });
 };
 const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';script.async=true;document.head.append(script);
})();
