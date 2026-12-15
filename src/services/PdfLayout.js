export function fitPageToBounds(width,height,maxWidth=595.28,maxHeight=841.89){
  for(const [name,value] of Object.entries({width,height,maxWidth,maxHeight})){
    if(!Number.isFinite(value)||value<=0)throw new RangeError(name+' must be a positive finite number');
  }
  const scale=Math.min(maxWidth/width,maxHeight/height);
  return {width:width*scale,height:height*scale,scale};
}
