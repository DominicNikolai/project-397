"use strict";

/* Inspired by Johann Karlsson's "Hex connectors" on codepen : https://codepen.io/DonKarlssonSan/pen/vYEPoWE
 and AndyMan's "Mad tiler" https://codepen.io/Manoylov/pen/YawxNv
*/

window.addEventListener("load",function() {

  let canv, ctx;   // canvas and context : global variables (I know :( )
  let maxx, maxy;  // canvas sizes (in pixels)

  let radiusH;    // hexagons radius (and side length)
  let grid;      // array of hexagons
  let nbxH, nbyH;  // grid size (in elements, not pixels) for hexagons
  let orgxH, orgyH; // for hexagons

  let fieldColor,  field3, field4;
  let scaleFieldColor, scaleField3, scaleField4;

  let globHue;         // undefined for random colors, numeric value for monochrome (including -1 for shades of grey)
  let baseHue;
  let bgHue;
  let chosenPattern;

// for animation
  let click;
  let tNext;

/*
function Mash() {
	var n = 0xefc8249d;
	var mash = function(data) {
		if ( data ) {
			data = data.toString();
			for (var i = 0; i < data.length; i++) {
				n += data.charCodeAt(i);
				var h = 0.02519603282416938 * n;
				n = h >>> 0;
				h -= n;
				h *= n;
				n = h >>> 0;
				h -= n;
				n += h * 0x100000000; // 2^32
			}
			return (n >>> 0) * 2.3283064365386963e-10; // 2^-32
		} else n = 0xefc8249d;
	};
  return mash;
}

  const mrandom = (function () {
    let mash = Mash(); return () => mash(1);
  })();// Math.random;
*/
// shortcuts for Math.…

  const mrandom = Math.random;
  const mfloor = Math.floor;
  const mround = Math.round;
  const mceil = Math.ceil;
  const mabs = Math.abs;
  const mmin = Math.min;
  const mmax = Math.max;

  const mPI = Math.PI;
  const mPIS2 = Math.PI / 2;
  const m2PI = Math.PI * 2;
  const msin = Math.sin;
  const mcos = Math.cos;
  const matan2 = Math.atan2;

  const mhypot = Math.hypot;
  const msqrt = Math.sqrt;

  const rac3   = msqrt(3);
  const rac3s2 = rac3 / 2;
  const mPIS3 = Math.PI / 3;

//-----------------------------------------------------------------------------
// miscellaneous functions
//-----------------------------------------------------------------------------

  function alea (min, max) {
// random number [min..max[ . If no max is provided, [0..min[

    if (typeof max == 'undefined') return min * mrandom();
    return min + (max - min) * mrandom();
  }

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  function intAlea (min, max) {
// random integer number [min..max[ . If no max is provided, [0..min[

    if (typeof max == 'undefined') {
      max = min; min = 0;
    }
    return mfloor(min + (max - min) * mrandom());
  } // intAlea

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
/* returns intermediate point between p0 and p1,
  alpha = 0 will return p0, alpha = 1 will return p1
  values of alpha outside [0,1] may be used to compute points outside the p0-p1 segment
*/
  function intermediate (p0, p1, alpha) {

    return [(1 - alpha) * p0[0] + alpha * p1[0],
            (1 - alpha) * p0[1] + alpha * p1[1]];
  } // function intermediate

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
  function distance (p0, p1) {

/* distance between points */

    return mhypot (p0[0] - p1[0], p0[1] - p1[1]);

  } // function distance

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  function randomElement(array) {
    return array[intAlea(array.length)];
  } // randomElement

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

  function removeElement(array, element) {
    let idx = array.indexOf(element);
    if (idx == -1) throw ('Bug ! indexOf -1 in removeElement');
    array.splice(idx, 1);
  } // removeElement

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
  function arrayShuffle (array) {
/* randomly changes the order of items in an array
   only the order is modified, not the elements
*/
  let k1, temp;
  for (let k = array.length - 1; k >= 1; --k) {
    k1 = intAlea(0, k + 1);
    temp = array[k];
    array[k] = array[k1];
    array[k1] = temp;
    } // for k
  return array
  } // arrayShuffle

//-----------------------------------------------------------------------------

function clonePoint(p) {
  return [p[0],p[1]];
}
//------------------------------------------------------------------------

function hexagon (kx, ky) {

  let k, th, x , y, xc, yc, fx, fy;
  let orient, magnitude;
  let colx, coly;
  let color, colH, colS, colL;

// coordinates of centre
  xc = orgxH + kx * 1.5 * radiusH;
  yc = orgyH + ky * radiusH * rac3;
  if (kx & 1) yc -= radiusH * rac3s2; // odd columns, centre a bit higher

// manage color
  colS = 100; colL = 50; // default values
  fx = fieldColor.noise2D(xc / scaleFieldColor, yc / scaleFieldColor); // -1 to 1

  if (globHue === undefined) {
    colH = ((fx + 1) * 150 + baseHue) % 360;
  } else {
    if (globHue === -1) {
      colH = 0; // arbitrary value
      colS = 0; // grey
      }
    else colH = globHue;
    colL = 50 + 30 * fx; // luminosity
  }
  color = `hsl(${colH}, ${colS}%, ${colL}%)`;

  fx = field3.noise2D(xc / scaleField3, yc / scaleField3); // -1 to 1
  fy = field4.noise2D(xc / scaleField4, yc / scaleField4);
  orient = matan2 (fy, fx);
  magnitude = mhypot(fy, fx); // msqrt(2);

  switch (chosenPattern) {

    case 1 : // hexagon with variable radius
      ctx.beginPath();
      for (k = th = 0; k < 6; th += mPIS3, ++k ) {
        [x, y] = radPos(magnitude, th);
        if (k == 0) ctx.moveTo(x, y);
        else ctx.lineTo(x,y);
      } // for k
      ctx.fillStyle = color;
      ctx.fill();
      break;

    case 2 : // big hexagon
      ctx.beginPath();
      for (k = th = 0; k < 6; th += mPIS3, ++k ) {
        x = xc + (radiusH + 0.5) * mcos(th);
        y = yc + (radiusH + 0.5) * msin(th);
        if (k == 0) ctx.moveTo(x, y);
        else ctx.lineTo(x,y);
      } // for k
      ctx.fillStyle = color;
      ctx.fill();
      break;

    case 3 : // compass needle
      ctx.beginPath();
      for (k = 0, th = orient; k < 4; th += mPIS2, ++k ) {
        [x, y] = radPos(magnitude * ((k & 1) ? 1:0.2), th);
        if (k == 0) ctx.moveTo(x, y);
        else ctx.lineTo(x,y);
      } // for k
      ctx.fillStyle = color;
      ctx.fill();
      break;

    case 4 : // codepen logo
      magnitude /= msqrt(2);
      let thcp = mPI / 10;
      let exc = 2 * msin(thcp) - 1;
      ctx.beginPath();
      let p0 = radPos(magnitude, orient - mPIS2 + thcp);
      let p1 = radPos(magnitude, orient);
      let p2 = radPos(magnitude, orient + mPIS2 - thcp);
      let p3 = radPos(magnitude * exc, orient);
      let p4 = radPos(magnitude, orient - mPIS2 + thcp + mPI);
      let p5 = radPos(magnitude, orient + mPI);
      let p6 = radPos(magnitude, orient + mPIS2 - thcp + mPI);
      let p7 = radPos(magnitude * exc, orient + mPI);

      ctx.moveTo (p0[0], p0[1]);
      ctx.lineTo (p1[0], p1[1]);
      ctx.lineTo (p2[0], p2[1]);
      ctx.lineTo (p3[0], p3[1]);
      ctx.lineTo (p0[0], p0[1]);
      ctx.lineTo (p6[0], p6[1]);
      ctx.lineTo (p7[0], p7[1]);
      ctx.lineTo (p4[0], p4[1]);
      ctx.lineTo (p5[0], p5[1]);
      ctx.lineTo (p6[0], p6[1]);

      ctx.moveTo (p1[0], p1[1]);
      ctx.lineTo (p7[0], p7[1]);
      ctx.moveTo (p2[0], p2[1]);
      ctx.lineTo (p4[0], p4[1]);
      ctx.moveTo (p3[0], p3[1]);
      ctx.lineTo (p5[0], p5[1]);
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.stroke();
      break;

    case 5 : // sharp triangle
      ctx.beginPath();
      for (k = 0, th = orient; k < 3; th += 2 * mPIS3, ++k ) {
        [x, y] = radPos(magnitude * (k ? 0.4 : 1), th);
        if (k==0)ctx.moveTo(x, y);
        else ctx.lineTo(x,y);
      } // for k
      ctx.fillStyle = color;
      ctx.fill();
      break;

    case 6 : // bubble
      magnitude /= msqrt(2);
      ctx.beginPath();
      ctx.arc(xc, yc, magnitude * radiusH, 0, m2PI);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(xc + magnitude * radiusH * mcos(orient) * 0.3,
              yc + magnitude * radiusH * msin(orient) * 0.3,
              magnitude * radiusH * 0.6, 0, m2PI);
      ctx.fillStyle = 'hsla(0,0%,100%,0.6)'; // transparent white for (poor !) 3D effect
      ctx.fillStyle = `hsla(${colH},50%,100%,0.6)`;
      ctx.fill();

      break;

    case 7 : // 3 branches star
      ctx.beginPath();
      ctx.beginPath();
      for (k = 0, th = orient; k < 6; th += mPIS3, ++k ) {
        [x, y] = radPos(magnitude * ((k & 1) ? 1:0.2), th);
        if (k == 0) ctx.moveTo(x, y);
        else ctx.lineTo(x,y);
      } // for k
      ctx.fillStyle = color;
      ctx.fill();
      break;

    default : // (case 8) rectangle
      ctx.beginPath();
      [x, y] = radPos(magnitude, orient) ;
      ctx.moveTo (x, y);
      [x, y] = radPos(magnitude, orient + mPIS3) ;
      ctx.lineTo (x, y);
      [x, y] = radPos(magnitude, orient + mPI) ;
      ctx.lineTo (x, y);
      [x, y] = radPos(magnitude, orient + mPIS3 + mPI) ;
      ctx.lineTo (x, y);
      ctx.fillStyle = color;
      ctx.fill();
      break;

  } // switch (patternChoice)

  function radPos (coeffRadius, angle) {
    return [xc + coeffRadius * radiusH * mcos(angle), yc + coeffRadius * radiusH * msin(angle)];
  } // function radPos
} // function hexagon

//-----------------------------------------------------------------------------

function createGrid() {
/* of hexagons */

  for (let ky = 0 ; ky < nbyH; ++ky) {
    for (let kx = 0 ; kx < nbxH; ++kx) {
      hexagon(kx, ky);
    } // for let kx
  } // for ky
} // createGrid

//-----------------------------------------------------------------------------
//-----------------------------------------------------------------------------
// returns false if nothing can be done, true if drawing done

function startOver() {

  let c1, c2, kbg; // temporary variables for bg color

// canvas dimensions

  maxx = window.innerWidth;
  maxy = window.innerHeight;

  canv.style.left = ((window.innerWidth ) - maxx) / 2 + 'px';
  canv.style.top = ((window.innerHeight ) - maxy) / 2 + 'px';

  ctx.canvas.width = maxx;
  ctx.canvas.height = maxy;
  ctx.lineCap = 'round';   // placed here because reset when canvas resized

// dimensions for hexagons
  radiusH = intAlea(10, 30);

  nbxH = mfloor(((maxx / radiusH) - 0.5) / 1.5) + 2;
  nbyH = mfloor(maxy / radiusH / rac3 - 0.5) + 2; //

  if (nbxH < 1 || nbyH < 1) return false; // nothing to draw

  orgxH = (maxx - radiusH * (1.5 * nbxH + 0.5)) / 2  + radiusH; // obvious, insn't it ?
  orgyH = (maxy - (radiusH * rac3 * (nbyH + 0.5))) / 2 + radiusH * rac3; // yet more obvious

// fields for color, size, orientation of patterns
  fieldColor = new SimplexNoise();
  field3 = new SimplexNoise();
  field4 = new SimplexNoise();
  scaleFieldColor = intAlea(200, 400);
  scaleField3 = scaleField4 = intAlea(200, 400);

// which pattern ?
  chosenPattern = patternChoice ? patternChoice : intAlea(1, 9);

// what style of color ?
  baseHue = globHue = intAlea(360);        // monochrome, given hue

  switch (colorChoice ? colorChoice : [1,1,2,2,2,3][intAlea(6)]) {
    case 1 : // flashy
      globHue = undefined;
      break;
    case 2 : // monochrome, given hue : do not change anything
      break;
    default : // shades of grey
      globHue = -1;
  } // switch (colorChoice

// which background ?
  bgHue = (baseHue + 180) % 360; // complimentary of patterns hue - if used

  ctx.clearRect(0, 0, maxx, maxy);
  kbg = bgChoice ? bgChoice : intAlea(1,12);
  switch (kbg) {
    case 1 :
    case 2 :
    case 3 :
    case 4 :
    case 5 :
    case 6 :
    case 7 : ctx.fillStyle = ['#000','#444','#ccc','#fff',
                              `hsl(${bgHue},100%,20%)`, `hsl(${bgHue},100%,50%)`, `hsl(${bgHue},100%,80%)`,
                             ][kbg - 1];
             ctx.fillRect(0, 0, maxx, maxy);
             break;
    case 8 :
    case 9 : c1 = ['#888','#999'][kbg - 8];
             c2 = ['#000','#fff'][kbg - 8];
             if (mrandom() < 0.5) [c1, c2] = [c2, c1];
             canv.style.background = `linear-gradient(${c1},${c2})`;
             break;

    case 10 :
    case 11 : c1 = [10, 60][kbg - 10];
              c2 = [40, 90][kbg - 10];
             if (mrandom() < 0.5) [c1, c2] = [c2, c1];
             canv.style.background = `linear-gradient(hsl(${bgHue},100%,${c1}%),hsl(${bgHue},100%,${c2}%))`;
             break;
  } // switch (bgChoice)

  createGrid();

  return true; // ok

} // startOver

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function clickCanvas(event) {
  if (event.target.tagName == 'CANVAS') {
    click = true;
  }

}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function animate(tStamp) {

  if (tNext && tStamp > tNext && autoRun) click = true; // autorun
  if (click && startOver()) {
    tNext = tStamp + 5000;
    click = false;
  }

  window.requestAnimationFrame(animate);

} // animate
//------------------------------------------------------------------------
let patternChoice = 0;
let colorChoice = 0;
let bgChoice = 0;
let autoRun = true;

function createControls() {
  controls3.addSelect('pattern :',['random','hexagon','filling hexagon',
                                   'compass needle','codepen logo','sharp triangle',
                                   'bubble','3 branches star','rectangle'],
                                   ()=>patternChoice, changePatternChoice);
  controls3.addSelect('color :',['random','flashy','shades of hue','shades of grey'],
                                   ()=>colorChoice, changeColorChoice);
  controls3.addSelect('background :',['random','black','dark grey','light grey', 'white',
                                      'dark hue','hue','light hue',
                                      'dark grey gradient','light grey gradient',
                                      'dark hue gradient','light hue gradient'
                                      ],
                                   ()=>bgChoice, changeBgChoice);

  controls3.addBool('<> Autorun',()=>autoRun, value => autoRun = value);

} // createControls

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function changePatternChoice(value) {
  patternChoice = value;
  click = true; // redraw
} //

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function changeColorChoice(value) {
  colorChoice = value;
  click = true; // redraw
} //
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function changeBgChoice(value) {
  bgChoice = value;
  click = true; // redraw
} //

//------------------------------------------------------------------------
//------------------------------------------------------------------------
// beginning of execution

  {
    canv = document.createElement('canvas');
    canv.style.position="absolute";
    document.body.appendChild(canv);
    ctx = canv.getContext('2d');
  } // canvas creation
  createControls();
  window.addEventListener('click',clickCanvas);
  animate();
  click = true; // to run startOver

}); // window load listener
/*
 * A fast javascript implementation of simplex noise by Jonas Wagner
 *
 * Based on a speed-improved simplex noise algorithm for 2D, 3D and 4D in Java.
 * Which is based on example code by Stefan Gustavson (stegu@itn.liu.se).
 * With Optimisations by Peter Eastman (peastman@drizzle.stanford.edu).
 * Better rank ordering method by Stefan Gustavson in 2012.
 *
 *
 * Copyright (C) 2012 Jonas Wagner
 *
 * Permission is hereby granted, free of charge, to any person obtaining
 * a copy of this software and associated documentation files (the
 * "Software"), to deal in the Software without restriction, including
 * without limitation the rights to use, copy, modify, merge, publish,
 * distribute, sublicense, and/or sell copies of the Software, and to
 * permit persons to whom the Software is furnished to do so, subject to
 * the following conditions:
 *
 * The above copyright notice and this permission notice shall be
 * included in all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND,
 * EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF
 * MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
 * NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE
 * LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION
 * OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION
 * WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
 *
 */
(function () {
"use strict";

var F2 = 0.5 * (Math.sqrt(3.0) - 1.0),
    G2 = (3.0 - Math.sqrt(3.0)) / 6.0,
    F3 = 1.0 / 3.0,
    G3 = 1.0 / 6.0,
    F4 = (Math.sqrt(5.0) - 1.0) / 4.0,
    G4 = (5.0 - Math.sqrt(5.0)) / 20.0;


function SimplexNoise(random) {
    if (!random) random = Math.random;
    this.p = new Uint8Array(256);
    this.perm = new Uint8Array(512);
    this.permMod12 = new Uint8Array(512);
    for (var i = 0; i < 256; i++) {
        this.p[i] = random() * 256;
    }
    for (i = 0; i < 512; i++) {
        this.perm[i] = this.p[i & 255];
        this.permMod12[i] = this.perm[i] % 12;
    }

}
SimplexNoise.prototype = {
    grad3: new Float32Array([1, 1, 0,
                            - 1, 1, 0,
                            1, - 1, 0,

                            - 1, - 1, 0,
                            1, 0, 1,
                            - 1, 0, 1,

                            1, 0, - 1,
                            - 1, 0, - 1,
                            0, 1, 1,

                            0, - 1, 1,
                            0, 1, - 1,
                            0, - 1, - 1]),
    noise2D: function (xin, yin) {
        var permMod12 = this.permMod12,
            perm = this.perm,
            grad3 = this.grad3;
        var n0=0, n1=0, n2=0; // Noise contributions from the three corners
        // Skew the input space to determine which simplex cell we're in
        var s = (xin + yin) * F2; // Hairy factor for 2D
        var i = Math.floor(xin + s);
        var j = Math.floor(yin + s);
        var t = (i + j) * G2;
        var X0 = i - t; // Unskew the cell origin back to (x,y) space
        var Y0 = j - t;
        var x0 = xin - X0; // The x,y distances from the cell origin
        var y0 = yin - Y0;
        // For the 2D case, the simplex shape is an equilateral triangle.
        // Determine which simplex we are in.
        var i1, j1; // Offsets for second (middle) corner of simplex in (i,j) coords
        if (x0 > y0) {
            i1 = 1;
            j1 = 0;
        } // lower triangle, XY order: (0,0)->(1,0)->(1,1)
        else {
            i1 = 0;
            j1 = 1;
        } // upper triangle, YX order: (0,0)->(0,1)->(1,1)
        // A step of (1,0) in (i,j) means a step of (1-c,-c) in (x,y), and
        // a step of (0,1) in (i,j) means a step of (-c,1-c) in (x,y), where
        // c = (3-sqrt(3))/6
        var x1 = x0 - i1 + G2; // Offsets for middle corner in (x,y) unskewed coords
        var y1 = y0 - j1 + G2;
        var x2 = x0 - 1.0 + 2.0 * G2; // Offsets for last corner in (x,y) unskewed coords
        var y2 = y0 - 1.0 + 2.0 * G2;
        // Work out the hashed gradient indices of the three simplex corners
        var ii = i & 255;
        var jj = j & 255;
        // Calculate the contribution from the three corners
        var t0 = 0.5 - x0 * x0 - y0 * y0;
        if (t0 >= 0) {
            var gi0 = permMod12[ii + perm[jj]] * 3;
            t0 *= t0;
            n0 = t0 * t0 * (grad3[gi0] * x0 + grad3[gi0 + 1] * y0); // (x,y) of grad3 used for 2D gradient
        }
        var t1 = 0.5 - x1 * x1 - y1 * y1;
        if (t1 >= 0) {
            var gi1 = permMod12[ii + i1 + perm[jj + j1]] * 3;
            t1 *= t1;
            n1 = t1 * t1 * (grad3[gi1] * x1 + grad3[gi1 + 1] * y1);
        }
        var t2 = 0.5 - x2 * x2 - y2 * y2;
        if (t2 >= 0) {
            var gi2 = permMod12[ii + 1 + perm[jj + 1]] * 3;
            t2 *= t2;
            n2 = t2 * t2 * (grad3[gi2] * x2 + grad3[gi2 + 1] * y2);
        }
        // Add contributions from each corner to get the final noise value.
        // The result is scaled to return values in the interval [-1,1].
        return 70.0 * (n0 + n1 + n2);
    }

};

window.SimplexNoise = SimplexNoise;

})();

let controls3; // scope global

let theDiv;
let rightMargin = 25;
let inputBgColor = '#009';
let controlsFontSize = '0.7em';
let selectFontSize = '0.9em'
let unfolded = false;
const racUID = 'l' + Math.floor(Math.random() * 1e15).toString() + 'l';
const CLASS_DISPLAYED = 'xrt45Pky7E';   // nobody else uses that !
let UIDcnt = 0;

//------------------------------------------------------------------------

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function placetheDiv() {

  let left = 0;
  let l1 = -1000;
  while (l1 != left) {
    l1 = left;
    left = window.innerWidth - rightMargin - fullWidth(theDiv);
    if (left < 0 ) left = 0;
    theDiv.style.left = left + 'px';
  }
} // placetheDiv

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function fullWidth(element) {
// returns full width in px : width + paddings + borders + margins

  if (!element) return 0;
  let cs = getComputedStyle(element);
  if (! cs ) return 0;
  let wwidth=0;

  wwidth += parseFloat(cs.width);
  wwidth += parseFloat(cs.marginRight);
  wwidth += parseFloat(cs.marginLeft);
  wwidth += parseFloat(cs.borderRightWidth);
  wwidth += parseFloat(cs.borderLeftWidth);
  wwidth += parseFloat(cs.paddingLeft);
  wwidth += parseFloat(cs.paddingRight);

  if (isNaN (wwidth)) return 0;
  return wwidth;

} // fullWidth(element)
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function addElement(nature) {
// adds theDiv a new DOM element of the type given by parameter
// returns this element

  let anElem = document.createElement(nature);
  theDiv.appendChild(anElem);
  if (! unfolded && theDiv.childNodes.length > 1) anElem.style.display = 'none';
  (anElem.hide = function(hide) {
    if (hide) {
      anElem.classList.remove(CLASS_DISPLAYED);
      anElem.style.display = 'none';
    }
    else {
      anElem.classList.add(CLASS_DISPLAYED);
      if (unfolded) anElem.style.display = 'block';
    }
  })(false); // initially not hidden
  return anElem;
} // addElement

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function addInput(label) {
// for internal use
// adds theDiv a new P element with some text and an input element of text type
// returns the p and input elements together in an array

 let theP = addComment(label);
 let theInput = document.createElement('input')
 theInput.setAttribute ('type','text');
 theInput.style.borderStyle = 'none';
 theInput.style.fontSize = controlsFontSize;
 theInput.style.backgroundColor = inputBgColor;
 theInput.style.color = '#FFF';
 theP.element.appendChild(theInput);
 return [theP.element, theInput];
} // addInput(label)

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function addNumber (label, min, max, get, set, intFlag) {
/* adds an input field for an integer value
 input parameters :
  - label : text to be written
  - min, max : minimum and maximum value for the integer. Both inclusive.
  - get : user-supplied function called without parameter, should return the
        value of the underlying variable (>= min, <= max)
  - set : user-supplied function called when the input value is modified.
        It has one parameter : the new value.Should be used to update the value
        of the underlying variable
  - intFlag : true for integers, false for floats

 returns an object with the following properties :
  - element : the full line (which contains the input)
  - input : the input element
*/
  let [theP, theInput] = addInput(label);
  let initValue = get();
  theInput.value = initValue; // on initialise la valeur
  theInput.setAttribute("size",intFlag ? 4 : 10);
  theInput.addEventListener('change', function () {
    let parseFunc = intFlag ? parseInt : parseFloat;
    let x = parseFunc(theInput.value,10);
    if ( ! isNaN (x) ) {
      if (x < min ) {
        x = min;
      }
      if (x > max) {
        x = max;
      }
      theInput.value = x;
      set (x);
    } // si c'est bien un nombre
  }); // theInput.change
  placetheDiv();
  return { element: theP,
           input: theInput
         };
} // addNumber
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function addFloat (label, min, max, get, set) {
/* (see addNumber) */
  return addNumber(label, min, max, get, set, false);
} // addFloat

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function addInteger (label, min, max, get, set) {
/* (see addNumber) */
  return addNumber(label, min, max, get, set, true);
} // addInteger

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function addBool (label, get, set) {
/* adds a checbox input field for an boolean value
 input parameters :
  - label : text to be written
  - get : user-supplied function called without parameter, should return the boolean
        value of the underlying variable ( true = checked, false = unchecked )
  - set : user-supplied function called when the input value is modified.
        It has one parameter : the new value. Should be used to update the value
        of the underlying variable

 returns an object with the following properties :
  - element : the full line (which contains the input)
  - input : the input element

label may contain a <> character sequence to denote the place
where the checkBox will appear. Only the first <> sequence will be
considered ; if none, the check box will appear after the label, like if
the <> sequence had been appended to it.

*/
  let chn1 = '';
  let chn2 = '';
  let poscar = label.indexOf('<>'); // place of checkbox
  if (poscar == -1) poscar = label.length;
  chn1 = label.substring(0, poscar);
  chn2 = label.substring(poscar + 2);

  let theP = addComment(chn1);
  let theInput = document.createElement('input')
  theInput.setAttribute ('type', 'checkbox');

  theInput.style.fontSize = controlsFontSize;
  theP.element.appendChild(theInput);

  theP.element.appendChild(document.createTextNode(chn2));
  let initValue = get();
  theInput.checked = initValue;
  theInput.addEventListener('change', function () {
    let x = theInput.checked;
    set (x);
  }); // theInput.change
  placetheDiv();
  return { element: theP.element,
            input: theInput
         };

} // addBool
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function addHr () {
  return {element: addElement('hr')};
} // addHr
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function addComment(texte) {
// adds a non alterable text element

  let element = addElement ('p');
  element.style.marginTop='3px';
  element.style.marginBottom='3px';
  element.appendChild(document.createTextNode(texte));
//  console.log (fullWidth(theDiv));
  placetheDiv();
  return { element: element };

} // addComment

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -

function addButton(label, buttonText, action) {
// adds a button - actually, a <span> inside a <p>
/* label may contain a <> character sequence to denote the place
where the button will appear. Only the first  sequence will be
considered ; if none, the button will appear after the label, like if
the <> sequence had been appended to it.

*/
  let chn1 = '';
  let chn2 = '';
  let poscar = label.indexOf('<>'); // place of checkbox
  if (poscar == -1) poscar = label.length;
  chn1 = label.substring(0, poscar);
  chn2 = label.substring(poscar + 2);

  let theP = addComment(chn1);
  if (chn1 === '' && chn2 === '') theP.element.style.textAlign = 'center';
  let theBut = document.createElement('span');
  theBut.appendChild(document.createTextNode(buttonText));
  theBut.style.paddingRight = '2px';
  theBut.style.paddingLeft = '2px';
  theBut.style.borderRadius = '3px';
  theBut.style.backgroundColor = '#CCC';
  theBut.style.color = '#000';
  theBut.style.border = '0 none black';
  theBut.style.cursor = 'pointer';
  theBut.addEventListener('click',action);
  theP.element.appendChild(theBut);
  theP.element.appendChild(document.createTextNode(chn2));
//  console.log (fullWidth(theDiv));
  placetheDiv();
  return {element: theP.element,
          button: theBut};

} // addButton

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function addRadio( list, get, set) {
/* adds a set of radio buttons where not more than one can be acivated at the
same time.
 input parameters :
  - list : array of labels; each label may include a <> character sequence to
  denote the place where the button will appear. Default position is beginning of label
  - get : user-supplied function called without parameter, should return the
        value of the underlying variable :
         integer value 0..liste.length - 1 : corresponding element is checked
         other values ('undefined' strongly suggested) : no option is checked
  - set : user-supplied function called when any of the buttons is clicked.
        It has one parameter : the new value. Should be used to update the value
        of the underlying variable. The new value may be 'undefined' or
        integer, see get parameter description.


 returns an array of objects, each object having the following properties :
  - element : the full line (which contains the input)
  - input : the input element
*/

  let initValue = get();
  let nomR = racUID + (UIDcnt++).toString();
  let lc = list.map((label, index, arr) => {
    let rad = document.createElement('input');
    rad.setAttribute('type', 'radio');
    rad.setAttribute('name', nomR);
    rad.setAttribute('value', index);
    rad.style.fontSize = controlsFontSize;
    let chn1 = '';
    let chn2 = '';
    let poscar = label.indexOf('<>'); // place of checkbox
    if (poscar == -1) chn2 = label;
    else {
      chn1 = label.substring(0, poscar);
      chn2 = label.substring(poscar + 2);
    }
    let theP = addComment(chn1);
    if (typeof(initValue) == 'number' && initValue == index) {
      rad.setAttribute('checked','checked');
    }
    rad.addEventListener('change', radioCallBack(nomR, set));
    theP.element.appendChild(rad);
    theP.element.appendChild(document.createTextNode(chn2));
    return {element: theP.element, input: rad};
  }); // list.map

  placetheDiv();
  return lc;
} // function addRadio

// callback created here to avoid closures that keep undesired references
function radioCallBack (name, fn) {
  return function () {
    fn(parseInt(document.querySelector(`input[name="${name}"]:checked`).value,10));
  }
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function addSelect(prompt, list, get, set) {
/* adds a SELECT control.
 input parameters :
  - prompt : text, will be displayed at the top of the control
  - list : array of labels for option elements
  - get : user-supplied function called without parameter, should return the
        value of the underlying variable :
         integer value 0..list.length - 1 : corresponding element is selected
  - set : user-supplied function called when Select value is changed.
        It has one parameter : the new value. Should be used to update the value
        of the underlying variable. The new value may be 'undefined' or
        integer, see get parameter description.

  There is no multiple options possibility

 returns an object with the following properties :
  - element : the full line (which contains the input)
  - input : the input element
*/

  let initValue = get();
  let theP = addComment(prompt);
  theP.element.innerHTML += '<br>';
  let theSelect = document.createElement('select');
  theSelect.style.fontSize = selectFontSize;
  let lc = list.map((label, index, arr) => {
    let opt = document.createElement('option');
    opt.setAttribute('value', index);
//    opt.style.fontSize = controlsFontSize;
    opt.appendChild(document.createTextNode(label));
    if (typeof(initValue) == 'number' && initValue == index) {
      opt.setAttribute('selected','selected');
    }
/*
    rad.addEventListener('change', function() {
      set(document.querySelector(`input[name="${nomR}"]:checked`).value);
    }); */

    theSelect.appendChild(opt);
  }); // list.map
  theSelect.addEventListener('change', selectCallBack(set));
  theP.element.appendChild(theSelect);
  placetheDiv();
  return {element: theP.element, select: theSelect} ;
} // function addSelect

// callback created here to avoid closures that keep undesired references
function selectCallBack (fn) {
  return function () {
    fn(parseInt(this.value,10));
  }
}

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
function addColor(prompt, get, set) {

  let initValue = get();
  let theP = addComment(prompt);
//  theP.element.innerHTML += '<br>';
  let theInput = document.createElement('input')
  theInput.setAttribute ('type', 'color');
  theInput.style.height = '1.1em';
  theInput.style.width = '4em';
  if (initValue) theInput.value = initValue;

  theP.element.appendChild(theInput);

  theInput.addEventListener('change', function () {
    let x = theInput.value;
    set (x);
  }); // theInput.change
  placetheDiv();
  return { element: theP.element,
            input: theInput
         };
} // addColor

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
let show = ( function () {

/*
hides / displays theDiv according to the boolShow parameter value.
  Without parameter, toggles between both states
*/
  let state = true; // private static variable

  return function (boolShow) {
    if (typeof boolShow != 'undefined') {
      state = boolShow;
    } else {
      state = ! state;
    }
    if (state) {
      theDiv.style.display = 'block';
      placetheDiv();
    } else {
      theDiv.style.display = 'none';
    }
  } // function (boolShow)
})() // show

// - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -
// beginning of execution

  theDiv = document.createElement('div');
  {
    let boxTitle = addComment('Controls');
    boxTitle.element.style.fontWeight = 'bold';
    boxTitle.element.style.cursor = 'pointer';
    boxTitle.element.style.border = '1px solid white '
    boxTitle.element.style.textAlign = 'center';
    boxTitle.element.addEventListener ('click', () => {
      unfolded = ! unfolded;
      theDiv.childNodes.forEach ( (node,kNode) => {
        if (node != boxTitle.element) {
          node.style.display = (unfolded && node.classList.contains(CLASS_DISPLAYED))? 'block' : 'none';
        }
      }); // theDiv.getChildNodes.forEach
      placetheDiv();
    }); // click event Listener
  }

  document.body.appendChild(theDiv);
  theDiv.style.backgroundColor = '#000';
  theDiv.style.color = '#FFF';
  theDiv.style.fontFamily = 'Arial, Helvetica, "Liberation Sans", FreeSans, sans-serif';
  theDiv.style.fontSize = controlsFontSize;
  theDiv.style.zIndex = 1000; // foreground
  theDiv.style.position = 'absolute';
  theDiv.style.top = '10px';
  theDiv.style.left = '500px';
  theDiv.style.padding = '3px';

  controls3 = {
    theDiv: theDiv,
    addComment: addComment,
    addInteger : addInteger,
    addFloat : addFloat,
    addBool : addBool,
    addButton : addButton,
    addRadio : addRadio,
    addHr : addHr,
    addSelect : addSelect,
    addColor : addColor,
    show: show
  } // controls

//----------------------------------------------------------------------------
//----------------------------------------------------------------------------
window.addEventListener('resize', function() {
  placetheDiv();
});  // window.addEventListener('resize')

