/** Closed-outline, black-on-white artwork designed for flood-fill coloring. */
const P=(d:string)=>'<path d="'+d+'"/>';
const C=(x:number,y:number,r:number)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'"/>';
const E=(x:number,y:number,rx:number,ry:number)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'"/>';
const G=(s:string)=>'<g>'+s+'</g>';
const line='<g fill="white" stroke="black" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">';
const star=(x:number,y:number,r:number)=>{
 const v=Array.from({length:10},(_,i)=>{const a=i*Math.PI/5-Math.PI/2,rr=i%2?r*.47:r;return [x+Math.cos(a)*rr,y+Math.sin(a)*rr]});
 return P('M'+v.map(p=>p.map(n=>n.toFixed(1)).join(' ')).join('L')+'Z');
};
const flower=(x:number,y:number,r:number,n=12)=>{
 let s='';
 for(let i=0;i<n;i++){const a=i*2*Math.PI/n,sn=Math.sin(a),cs=Math.cos(a); const ox=x+cs*r*.66,oy=y+sn*r*.66;
 s+='<ellipse cx="'+ox.toFixed(1)+'" cy="'+oy.toFixed(1)+'" rx="'+(r*.48).toFixed(1)+'" ry="'+(r*.18).toFixed(1)+'" transform="rotate('+((a*180/Math.PI)+90).toFixed(1)+' '+ox.toFixed(1)+' '+oy.toFixed(1)+')"/>';
 }return G(s+C(x,y,r*.20));
};
const snow=(x:number,y:number,r:number)=>G(Array.from({length:6},(_,i)=>{
 const a=Math.PI*i/3,cs=Math.cos(a),sn=Math.sin(a);const p=(u:number,v:number)=>[(x+u*cs-v*sn).toFixed(1),(y+u*sn+v*cs).toFixed(1)].join(' ');
 return P('M'+p(r*.13,-r*.11)+'L'+p(r*.52,-r*.11)+'L'+p(r*.67,-r*.30)+'L'+p(r*.8,-r*.22)+'L'+p(r*.66,0)+'L'+p(r*.8,r*.22)+'L'+p(r*.67,r*.30)+'L'+p(r*.52,r*.11)+'L'+p(r*.13,r*.11)+'Z');
 }).join('')+C(x,y,r*.15));
const evergreen=(x:number,y:number,scale=1)=>'<g transform="translate('+x+' '+y+') scale('+scale+')">'+P('M-12 80H12V25H-12Z')+P('M0 -100L-48 -20L-25 -25L-65 45Q-35 61 0 44Q35 61 65 45L25 -25L48 -20Z')+P('M-28 -3Q0 12 28 -3L20 20Q0 30 -20 20Z')+'</g>';
const base=(body:string)=>'<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><rect width="800" height="1000" fill="#fff"/>'+line+body+'</g></svg>';
const fireworks=()=>{
 let t=flower(398,224,142,14)+flower(194,402,91,12)+flower(611,402,91,12);
 t+=star(398,224,48)+star(194,402,30)+star(611,402,30);
 [[112,130],[668,131],[90,595],[708,611],[372,526],[492,553],[254,106],[566,92]].forEach(([x,y],i)=>t+=i%2?C(x,y,12):star(x,y,20));
 t+=G(P('M392 735L377 925H423L408 735Z')+P('M193 805L164 943H208L225 805Z')+P('M596 805L577 943H621L615 805Z'));
 t+=P('M320 738L399 618L475 738Z')+P('M125 800L203 699L259 814Z')+P('M541 814L600 699L669 800Z');
 t+=P('M379 760L418 790L375 820L412 851L375 882')+P('M172 832L214 866L180 896')+P('M582 832L621 867L586 896');
 t+=P('M84 948Q143 895 214 948Q288 894 352 948Q410 907 475 948Q555 895 628 948Q700 909 745 948L745 980H84Z');
 return base(t);
};
const cocoa=()=>{
 let s=P('M110 242V99H686V449H110Z')+P('M125 256H672V279H125Z')+P('M386 99V449H406V99Z');
 s+=evergreen(240,245,.70)+evergreen(563,245,.72)+snow(184,174,22)+snow(612,155,18);
 s+=C(306,187,8)+C(489,173,8)+C(519,233,9)+C(176,319,8);
 // bundled scarf, mug, handle, marshmallows, cocoa
 s+=P('M167 618Q102 501 205 464L597 464Q688 466 628 615L625 807Q605 876 526 888H268Q191 875 180 805Z');
 s+=P('M611 566Q741 515 746 637Q746 745 627 754L626 683Q695 702 697 637Q695 595 620 623Z');
 s+=E(392,477,229,47)+E(395,478,205,30);
 s+=P('M236 450Q202 395 267 377Q307 366 333 418Q357 359 404 387Q437 409 423 441Q455 372 517 397Q558 430 545 464Z');
 s+=P('M301 383Q275 331 322 310Q376 290 392 346Q442 283 490 318Q535 352 489 404Z');
 s+=P('M475 417L554 268Q563 251 585 264L603 277L525 446Z')+P('M554 273Q579 272 597 289');
 s+=P('M276 888Q314 925 362 901Q417 923 454 890Q523 912 554 882');
 s+=snow(402,666,76);
 s+=P('M81 929Q147 854 222 920Q173 944 81 958Z')+P('M564 933Q644 856 730 924Q686 956 564 961Z');
 return base(s);
};
const lighthouse=()=>{
 let s=P('M24 735Q132 701 224 732Q290 690 358 722Q454 688 558 728Q679 682 777 733L777 963H24Z');
 s+=P('M291 760L325 240H477L510 762Z');
 s+=P('M317 241H484V269H317Z')+P('M330 158H464V240H330Z')+P('M308 153L401 93L490 153Z');
 s+=P('M348 177H374V223H348Z')+P('M385 177H411V223H385Z')+P('M422 177H448V223H422Z');
 s+=P('M322 272H475L480 293H319Z')+P('M337 352L468 352L471 388H334Z')+P('M357 488H390V548H357Z')+P('M433 603H463V673H433Z');
 s+=P('M103 747L105 589L203 521L300 590L296 750Z')+P('M91 587L206 491L318 585L300 605L206 522L110 605Z')+P('M139 632H174V697H139Z')+P('M204 632H241V697H204Z');
 for(const [x,y] of [[110,825],[260,864],[408,810],[577,842],[702,887],[510,926]])s+=E(x,y,Math.max(25,76-y/20),33);
 s+=P('M69 345Q140 270 215 348Q145 327 69 345Z')+P('M546 346Q619 278 704 348Q615 324 546 346Z');
 s+=P('M544 178Q575 142 613 180Q642 147 675 179Q617 172 613 192Q587 168 544 178Z');
 s+=C(101,231,12)+C(709,250,12);
 return base(s);
};
const seaside=()=>{
 let s=P('M15 583Q145 542 264 586Q376 550 487 584Q647 539 784 580L784 980H15Z');
 // closed individual water bands
 for(let j=0;j<3;j++){let y=672+j*96;s+=P('M90 '+y+'Q176 '+(y-23)+' 258 '+y+'Q348 '+(y+20)+' 441 '+y+'Q583 '+(y-27)+' 711 '+y+'L711 '+(y+16)+'Q583 '+(y-11)+' 441 '+(y+16)+'Q348 '+(y+36)+' 258 '+(y+16)+'Q176 '+(y-7)+' 90 '+(y+16)+'Z');}
 s+=P('M332 734L336 298L356 298L352 734Z');
 s+=P('M344 312Q220 231 81 343Q188 339 234 384Q292 338 344 343Q421 273 479 350Q547 305 627 342Q499 178 344 312Z');
 s+=P('M358 287Q363 269 377 272Q391 281 386 293Z');
 s+=P('M147 630L217 481L300 629Z')+P('M142 631H309L286 648H166Z');
 s+=P('M438 648L439 524L455 524L455 648Z')+P('M447 523L447 465L522 520Z')+P('M427 654H543L525 679H449Z');
 s+=P('M180 783Q173 705 246 700Q317 701 313 760L277 781Z')+P('M235 779L266 901H301L267 773Z');
 s+=P('M209 753L269 889L289 889L235 742Z');
 s+=P('M465 867Q483 792 515 826Q527 782 544 835Q563 799 577 846L594 880Z');
 s+=P('M78 899Q103 844 129 895Q146 847 165 906Q187 849 207 911L207 946H78Z');
 s+=P('M620 815Q671 748 714 815L701 837H642Z');
 s+=star(617,923,35)+P('M270 940Q286 891 317 939Q343 884 371 940Z');
 return base(s);
};
const owl=()=>{
 let s=evergreen(121,305,.75)+evergreen(685,294,.71);
 s+=P('M61 714Q298 672 538 719Q654 738 759 685L747 722Q620 788 523 752Q274 704 67 748Z');
 s+=P('M268 564Q235 420 284 279Q317 228 387 273Q456 222 509 282Q569 390 528 572Q503 695 401 703Q307 688 268 564Z');
 s+=P('M281 305Q254 234 288 233L350 278Z')+P('M449 280L520 233Q559 223 538 306Z');
 s+=E(341,394,73,88)+E(464,394,73,88);
 s+=C(339,394,37)+C(466,394,37)+C(346,388,10)+C(473,388,10);
 s+=P('M384 439L402 478L421 439Z');
 s+=P('M286 493Q337 506 344 590Q307 603 273 571Z')+P('M516 493Q470 508 464 590Q507 600 531 570Z');
 s+=P('M332 584Q398 622 468 584Q453 665 400 678Q342 667 332 584Z');
 s+=P('M365 690L362 726H376L381 691Z')+P('M425 691L428 727H443L440 690Z');
 s+=P('M119 261Q161 170 211 247Q164 297 119 261Z')+P('M609 256Q665 163 707 246Q654 290 609 256Z');
 for(const [x,y] of [[120,770],[210,817],[580,818],[678,775]])s+=P('M'+x+' '+y+'Q'+(x+18)+' '+(y-55)+' '+(x+40)+' '+y+'Q'+(x+18)+' '+(y+18)+' '+x+' '+y+'Z');
 return base(s);
};
const fox=()=>{
 let s=P('M183 771Q138 676 206 627Q243 604 282 650L305 768Z')+P('M508 766Q624 674 652 540Q725 653 651 791Q582 834 508 766Z');
 s+=P('M285 501Q267 365 343 303L391 352Q456 287 520 316L537 497Q592 539 580 651Q557 769 412 785Q303 765 280 654Q257 559 285 501Z');
 s+=P('M288 368L293 232L375 297Z')+P('M460 299L550 229L540 370Z');
 s+=P('M307 368Q399 311 525 377Q524 491 403 536Q293 501 307 368Z');
 s+=E(347,418,17,27)+E(460,418,17,27)+C(347,425,6)+C(461,425,6);
 s+=P('M383 462L423 462L402 482Z')+P('M375 493Q402 510 428 493L412 521H389Z');
 s+=P('M350 556Q404 590 458 556Q453 715 406 751Q359 715 350 556Z');
 s+=P('M316 708Q351 674 376 710L371 784H311Z')+P('M439 707Q474 675 502 711L506 784H445Z');
 s+=P('M180 800Q210 690 249 803Q275 727 292 821L291 866H177Z')+P('M527 836Q555 743 581 831Q608 752 635 827L638 865H523Z');
 // flowers and leaf shapes enclosed
 for(const [x,y] of [[138,622],[653,454],[150,916],[650,918]]){s+=flower(x,y,27,5);}
 for(const [x,y] of [[135,536],[185,468],[624,374],[680,320]])s+=E(x,y,22,13);
 return base(s);
};
export const closedColoringArt:Record<string,string>={
 "midnight-celebration":fireworks(),
 "cozy-cup-of-cocoa":cocoa(),
 "lighthouse-by-the-sea":lighthouse(),
 "seaside-escape":seaside(),
 "owl-in-the-pines":owl(),
 "woodland-fox":fox()
};
