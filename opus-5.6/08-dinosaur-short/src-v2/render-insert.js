// frames 1242..1979 of v2 (20.7 s to 33.0 s); the rest of the picture is the first version, unchanged. args: part parts
const {spawn}=require('child_process');const {draw,W,H}=require('./main');const {createCanvas}=require('@napi-rs/canvas');
(async()=>{const [i,n]=process.argv.slice(2).map(Number),A=1242,B=1980,a=A+Math.floor((B-A)*i/n),b=A+Math.floor((B-A)*(i+1)/n);
const ff=spawn('ffmpeg',['-v','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${W}x${H}`,'-r','60','-i','-','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','10','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',`${__dirname}/../out/ins${i}.mp4`],{stdio:['pipe','inherit','inherit']});
const cv=createCanvas(W,H),c=cv.getContext('2d');for(let f=a;f<b;f++){draw(c,f/60);if(!ff.stdin.write(Buffer.from(cv.data())))await new Promise(r=>ff.stdin.once('drain',r))}ff.stdin.end()})()
