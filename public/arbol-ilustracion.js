export function drawTree(canvas) {
  const ctx = canvas.getContext("2d");
  ctx.setTransform(2,0,0,2,0,0);
  ctx.clearRect(0,0,600,465);
  let seed = 4381;
  const random = () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  };
  function stroke(commands,width,color) {
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(commands));
  }
  function fill(commands,color) {
    ctx.fillStyle = color;
    ctx.fill(new Path2D(commands));
  }
  function ellipse(x,y,rx,ry,color,angle=0) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x,y,rx,ry,angle,0,Math.PI*2);
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(302,177,32,302,177,246);
  glow.addColorStop(0,"#eccd8a73");
  glow.addColorStop(.47,"#b3bf7760");
  glow.addColorStop(1,"#aabe7c00");
  ellipse(302,184,246,216,glow);
  for (let ring=0;ring<2;ring++) {
    ctx.strokeStyle = ring ? "#eaca8852" : "#ddc1908c";
    ctx.lineWidth = ring ? .72 : 1;
    ctx.beginPath();
    ctx.ellipse(300,207,211+ring*9,176+ring*8,0,0,Math.PI*2);
    ctx.stroke();
  }
  for (let i=0;i<155;i++) {
    const x=54+random()*492;
    const y=20+random()*432;
    const bigger = i % 12 === 0;
    const radius = bigger ? 1.5 : .5+random()*.65;
    ellipse(x,y,radius,radius,bigger ? "#f1d59eb0" : "#ecdc9a57");
    if (bigger) {
      stroke("M"+(x-3)+" "+y+" h6 M"+x+" "+(y-3)+" v6",.55,"#f1d59e87");
    }
  }
  const canopy = [
    [143,174,66,39],[182,130,64,46],[227,102,64,50],[274,85,63,47],
    [331,84,68,49],[390,103,63,48],[432,133,66,46],[460,171,62,43],
    [412,206,72,43],[347,175,70,49],[283,162,76,50],[225,175,73,47],[185,199,63,42]
  ];
  const colors = ["#718f54","#94b16d","#4f7145","#b2c785","#d0ce8d","#dfb870","#e1ae81","#668554","#d6a5a2","#eac7a9"];
  function foliage(foreground) {
    canopy.forEach(([cx,cy,rx,ry],cluster) => {
      for (let i=0;i<(foreground ? 63 : 52);i++) {
        const angle = random()*Math.PI*2;
        const distance = Math.sqrt(random());
        const x = cx+Math.cos(angle)*distance*rx;
        const y = cy+Math.sin(angle)*distance*ry;
        const length = 3.5+random()*(foreground ? 6.8 : 9.5);
        const width = length*(.27+random()*.21);
        const tilt = random()*Math.PI;
        const special = cluster === 0 || cluster === 4 || cluster === 8;
        const palette = random();
        const index = special && palette>.64 ? 5+Math.floor(random()*5) : Math.floor(random()*6);
        ctx.globalAlpha = foreground ? .61+random()*.35 : .36+random()*.37;
        ellipse(x,y,length,width,colors[index],tilt);
        if (foreground && i%6===0) {
          ctx.globalAlpha = .35;
          stroke("M"+(x-Math.cos(tilt)*length*.7)+" "+(y-Math.sin(tilt)*length*.7)+" L"+(x+Math.cos(tilt)*length*.75)+" "+(y+Math.sin(tilt)*length*.75),.65,"#f5e7b7");
        }
      }
    });
    ctx.globalAlpha = 1;
  }
  foliage(false);
  const wood = ctx.createLinearGradient(248,181,356,346);
  wood.addColorStop(0,"#dabc81");
  wood.addColorStop(.27,"#ac8457");
  wood.addColorStop(.56,"#e1b779");
  wood.addColorStop(1,"#846147");
  fill("M248 386 C279 365 286 338 284 302 C283 266 274 244 251 219 C266 225 280 243 293 250 C295 220 284 195 255 167 C282 178 298 206 305 222 C321 205 334 185 370 161 C344 196 327 223 324 246 C340 227 361 224 390 211 C358 235 333 263 324 302 C317 343 326 365 351 388 C326 383 308 390 302 414 C296 398 293 383 276 389 Z",wood);
  const branches = [
    ["M296 282 C277 233 218 220 172 209 C154 204 145 198 132 189",7],
    ["M281 250 C261 219 251 187 225 160 C211 145 196 135 169 132",7],
    ["M270 221 C243 198 211 187 190 161",4],
    ["M300 242 C293 200 278 160 253 132 C240 119 223 109 212 104",6],
    ["M297 210 C293 182 299 152 306 126 C309 114 310 103 306 89",6],
    ["M308 234 C322 199 336 170 369 135 C386 117 401 115 412 113",7],
    ["M326 258 C352 226 397 221 443 198 C457 190 467 184 475 173",6],
    ["M363 230 C391 208 401 185 421 170 C434 160 443 153 458 153",5],
    ["M337 189 C349 157 350 132 342 108",4],
    ["M376 222 C405 216 428 223 449 211",3],
    ["M259 228 C229 220 199 226 175 222",3],
    ["M293 168 C285 145 270 135 267 104",3]
  ];
  branches.forEach(([path,width])=>stroke(path,width,wood));
  foliage(true);
  const veins = [
    ["M288 374 C304 339 289 293 303 267 C303 234 314 202 323 193",1.9],
    ["M312 379 C310 335 308 304 322 266",1.15],
    ["M278 368 C292 335 291 311 284 288",1.1],
    ["M282 363 C258 382 216 384 189 398 C175 405 147 403 128 415",4.8],
    ["M281 370 C260 394 248 395 223 405 C204 413 195 419 184 431",3.4],
    ["M306 373 C313 390 337 399 354 414 C359 418 372 419 387 432",4.25],
    ["M321 374 C348 389 376 382 406 395 C424 401 448 405 464 415",3.8],
    ["M297 380 C285 396 269 403 261 424",2.9],
    ["M199 394 C175 385 162 389 151 383 M229 403 C219 411 215 421 208 425",1.1],
    ["M375 388 C387 382 402 384 417 380 M354 414 C364 411 378 411 395 418",1.35],
    ["M335 399 C338 409 337 417 343 426 M273 411 C262 411 244 418 237 425",1.1]
  ];
  veins.forEach(([path,width])=>stroke(path,width,width>2 ? wood : "#ebc98cb2"));
  const fruits = [[144,180],[180,182],[202,207],[226,146],[268,129],[260,191],[324,134],[354,185],[393,154],[421,181],[453,153],[442,205],[198,150],[396,205]];
  fruits.forEach(([x,y],i)=>{
    const size = 4.4+(i%4)*.7;
    const fruit = ctx.createRadialGradient(x-1.5,y-2,0,x,y,size+1.8);
    fruit.addColorStop(0,i%3 ? "#f7c587" : "#f5b3ac");
    fruit.addColorStop(.55,i%3 ? "#d98858" : "#d88387");
    fruit.addColorStop(1,i%3 ? "#9b5546" : "#985969");
    stroke("M"+(x-1)+" "+(y-4)+" q2 -5 4 -7",1.15,"#e7cb8a");
    ellipse(x,y,size,size*1.13,fruit,-.28);
  });
}
