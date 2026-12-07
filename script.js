let SHIFT = 0;
let XHB_PREVIEW_MODE = 0;
let TEXT_DISPLAY_PERSISTENT = "";
let MARK_EXISTS = false;
let MARK_X = 0;
let MARK_Y = 0;
let MARK_TIME = 0;

let CROSSHAIRFRAME = 0;
let MOUSE_LASTX = 0;
let MOUSE_LASTY = 0;
	
function parse_day(d) {
	return ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d];
}

//days since the unix epoch in user timezone
function days_from_epoch(ts) {
	let now = new Date();
	return Math.floor(ts/86400000 - now.getTimezoneOffset()/1440);
}

//returns only battles which have ended
function only_ended_battles(battles_list) {
	let a = [];
	for (i in battles_list) {
		if (battles_list[i].period == "end") a.push(battles_list[i]);
	}
	return a;
}

//always returns YYYY-MM-DD format current date in timezone
function assemble_datestring() {
	let now = new Date();
	let [m,d] = [(now.getMonth()+1).toString(),now.getDate().toString()];
	return now.getFullYear().toString()+"-"+(m.length-1?m:"0"+m)+"-"+(d.length-1?d:"0"+d);
}

//convert a botb pacific daylight time string that looks like this:
//YYYY-MM-DD hh-mm-ss
//into a unix timestamp (in milliseconds)
function pdt_to_epoch(pdt) {
	return Date.parse( pdt.slice(0,10)+"T"+pdt.slice(11,19)+".000-08:00" );
}

function clockstring(h,m) {
	let h2 = h.toString();
	h2 = (h2.length-1)?h2:"0"+h2;
	let m2 = m.toString();
	m2 = (m2.length-1)?m2:"0"+m2;
	return h2 + ":" + m2;
}

function decimal_hours_to_datetimestrings(inhours) {
	let now = new Date();
	
	//use a Date() to convert timestamp to day name in user timezone
	let mtimedaytextd = new Date(now.getTime() + Math.floor(inhours/24)*24*3600000);
	let mtimedaytext = parse_day(mtimedaytextd.getDay()) + " " + mtimedaytextd.getDate();
	
	let minutes = Math.floor( (inhours%1)*60 );
	let clocks = clockstring( Math.floor(inhours%24), minutes.toString() );
	let mtimetext = mtimedaytext + ", " + clocks;
	
	
	let nowdecimalhours = now.getHours() + now.getMinutes()/60;
	let mtimerelative = inhours - nowdecimalhours;
	
	//negative numbers need to be ceilinged or else -1 seconds gets floored to -1 days, -1 hours, -1 minutes.
	let rminutes = Math.floor((mtimerelative%1)*60);
	let days =        (mtimerelative<0) ? Math.ceil(mtimerelative/24)     : Math.floor(mtimerelative/24);
	let hours =    (mtimerelative%24<0) ? Math.ceil(mtimerelative%24)     : Math.floor(mtimerelative%24);
	let mtimerelativetext = days + "d " + hours + "h " + rminutes + "m";
	
	return [mtimetext,mtimerelativetext];
}


function textdisplay(t="") {
	let sep = "";
	if (TEXT_DISPLAY_PERSISTENT!="" & t!="") sep = " // ";
	document.getElementById("textdisplaywrite").textContent = TEXT_DISPLAY_PERSISTENT + sep + t;
}

//this is used for the mark feature
function set_textdisplay_persistent(t) {
	TEXT_DISPLAY_PERSISTENT = t;
}

//The text shadow color is the average of all 5 palette colors. Really!
//Takes the full concatenated palette hex and averages it.
function getTextShadow(hex) {
	let [r, g, b] = [0, 0, 0];
	let a = "";
	
	for (let i = 0; i < 30; i+=6) {
		r += parseInt( hex.slice(i  ,i+2), 16 );
		g += parseInt( hex.slice(i+2,i+4), 16 );
		b += parseInt( hex.slice(i+4,i+6), 16 );
	}
	//normalize, convert to hex, pad with a 0 if necessary, and concatenate
	[r, g, b].forEach(color => 
		a += Math.floor(color*.2).toString(16).padStart(2,"0")
	);
	
	return a;
}

//rrggbb rrggbb
function average_two_colors(c1,c2) {
	let [r, g, b] = [0, 0, 0];
	let a = "";
	
	r = parseInt(c1.slice(0,2),16) + parseInt(c2.slice(0,2),16);
	g = parseInt(c1.slice(2,4),16) + parseInt(c2.slice(2,4),16);
	b = parseInt(c1.slice(4,6),16) + parseInt(c2.slice(4,6),16);
	
	[r, g, b].forEach(color => 
		a += Math.floor(color*.5).toString(16).padStart(2,"0")
	);
	
	return a;
}

//update palette cookies
function updatePalette(id) {
	if (id == id.match(/[0-9]+/)[0]) { //pass numbers only
		let palettereq = new XMLHttpRequest();
		palettereq.addEventListener('load', (event) => setPaletteCookies(palettereq));
		palettereq.open('GET', 'https://battleofthebits.com/api/v1/palette/load/' + encodeURIComponent(id));
		palettereq.responseType = 'json';
		palettereq.send();
	}
}

//return value for a cookie's name
function getCookie(name){
	var pattern = RegExp(name + "=.[^;]*");
	var matched = document.cookie.match(pattern);
	if(matched){
		var cookie = matched[0].split('=');
		return cookie[1];
	}
	return false;
}

//synthesize a big hex number of all the hexcodes concatenated and store
function setPaletteCookies(botbpalette) {
	let r = botbpalette.response;
	document.cookie = "palette="+r.color1+r.color2+r.color3+r.color4+r.color5+";max-age=31536000;SameSite=Strict";
	location.reload()
}

function updateSpritesheet() {
	let spritesheetidreq = new XMLHttpRequest();
	spritesheetidreq.addEventListener('load', (event) => {
		let spritesheetversion = spritesheetidreq.response.spriteshit_version;
		
		let lnk = document.createElement("link");
		lnk.rel = "stylesheet";
		lnk.href = "https://battleofthebits.com/styles/spriteshit/"+spritesheetversion+".css";
		
		document.head.appendChild(lnk);
	});
	spritesheetidreq.open('GET', 'https://battleofthebits.com/api/v1/spriteshit/version/');
	spritesheetidreq.responseType = 'json';
	spritesheetidreq.send();
}

function skull(){
	s = document.createElement("style")
	s.textContent = `
		* {
			background-image: url(./badassskeleton.png) !important;
			background-attachment: fixed !important;
		}
		`
	document.body.appendChild(s);
}


window.addEventListener('DOMContentLoaded', (event) => {
	
	updateSpritesheet();
	
	//define 'globals' for the drawing functions.
	//if we wanted to define all the drawing functions outside
	//the event listener and not use globals we would have to
	//pass ctx into the functions every time which is annoying.
	const canvas = document.getElementById('main');
	const canvastop = document.getElementById('top');
	const width = canvas.clientWidth;   //probably 960px
	const height = canvas.clientHeight; //probably 800px
	const ctx = canvas.getContext('2d');
	const ctxtop = canvastop.getContext('2d');




	// ----------------------------------------------------------------------------------------------------------
	//    palette control
	//
	var storedPalette = getCookie("palette");
	//synthesizing more colors here, for more complex visuals
	//c34 is between color 3 and 4, c45 is between 4 and 5...
	//quite annoyingly this needs to be both js and css variables
	//first, define defaults (this is the "volcanic" palette)
	let [
		palettecolor1,
		palettecolor2,
		palettecolor3,
		palettecolor4,
		palettecolor5,
		palettecolorshadow,
		palettecolor34,
		palettecolor45,
		palettecolor14
	] = [
		"#cacaca",
		"#f76700",
		"#4a3553",
		"#000000cc",
		"#3e2239",
		"#666666",
		"#251a29",
		"#1f111c",
		"#656565"
	];
	if (storedPalette) {
		let c34 = average_two_colors(storedPalette.slice(12,18),storedPalette.slice(18,24));
		let c45 = average_two_colors(storedPalette.slice(18,24),storedPalette.slice(24,30));
		let c14 = average_two_colors(storedPalette.slice(0,6),storedPalette.slice(18,24));
		let ts  = getTextShadow(storedPalette);
		document.documentElement.style.cssText = 
			   "--color1: #"    + storedPalette.slice(0,6)
			+"; --color2: #"    + storedPalette.slice(6,12)
			+"; --color3: #"    + storedPalette.slice(12,18)
			+"; --color4: #"    + storedPalette.slice(18,24) + "cc"
			+"; --color5: #"    + storedPalette.slice(24,30)
			+"; --textshadow: #"+ ts
			+"; --color34: #"   + c34
			+"; --color45: #"   + c45
			+"; --color14: #"   + c14
			+";";
		[
			palettecolor1,
			palettecolor2,
			palettecolor3,
			palettecolor4,
			palettecolor5,
			palettecolorshadow,
			palettecolor34,
			palettecolor45,
			palettecolor14
		] = [
			storedPalette.slice(0,6),
			storedPalette.slice(6,12),
			storedPalette.slice(12,18),
			storedPalette.slice(18,24),
			storedPalette.slice(24,30),
			ts,
			c34,
			c45,
			c14
		].map(c => "#"+c.toString());
	}
	
	//run on enter key in palette text input
	var paletteinput = document.getElementById('pinput');
	paletteinput.addEventListener('change', (event) => {
		updatePalette(paletteinput.value);
	});
	// ----------------------------------------------------------------------------------------------------------





	//define units

	//columns are drawn in this ratio
	//| 1 |   6   |   6   |   6   |   6   |   6   |   6   |   6   | 
	//1 + 6*7 = 43

	//rows look like this (different units)
	//-----
	//  1
	//-----
	//  ...
	//
	//  12 (24 rows * 0.5)
	//
	//  ...
	//-----

	const xunit = width / 43;
	const yunit = (height-20)/ 13; //padding introduced because its cutting the bottom off???

	const paddingpx = 4;
	const linethickness = 1;

	const dayfontpx = 17;
	const dayfontcolor = palettecolor1;
	
	const fontpx = 11;
	const fontcolor = palettecolor1;
	
	const fontoutlinecolor = palettecolorshadow + "66";

	const bgAMcolor = 		palettecolor4;
	const bgPMcolor = 		palettecolor4;
	const bggridcolor =		palettecolor1+"66";

	const borderradius = 4;
	
	//recreation of botb's "topnoisegradient" texture so the canvas stuff matches the divs.
	const topshadegradient = ctx.createLinearGradient(0,0,0,35);
	topshadegradient.addColorStop(0, "#8A8A8A2B");
	topshadegradient.addColorStop(1, "#8A8A8A00");
	
	
	function coords_to_decimal_hours(x,y) {
		let hours = Math.max(y - yunit,0)/(yunit/2);
		return hours + 24 * Math.floor( Math.max(x-xunit,0)/(xunit*6));
	}
	
	function dashed_horizontal_line(x, y, w, thickness, dashes, dashratio, cx=ctx) {
		let onedash = w/dashes;
		for (let i = 0; i<dashes; i++) {
			//extra term (onedash*(1-dashratio))/dashes*i
			//makes up the extra space so the line ends on a dash and not a space
			cx.fillRect( x + onedash*i + (onedash*(1-dashratio))/dashes*i, y, onedash*dashratio, thickness);
		}
	}
	
	//text with a dropshadow. convolution kernel:
	//   t
 	//  sss
	//   s
	//you can pass context to this function if you want, but it defaults to ctx
	//(which is the lower, main context.) Honestly I'm just writing this because
	//I know in my heart that cx=ctx is a stupid thing to type and I should
	//change it.
	function draw_outlined_text(t,x,y,color="white",coloroutline="black",cx=ctx) {
		cx.fillStyle = coloroutline;
		cx.fillText(t,x-1,y+1);
		cx.fillText(t,x+1,y+1);
		cx.fillText(t,x,y+1);
		cx.fillText(t,x,y+2);
		cx.fillStyle = color;
		cx.fillText(t,x,y);
	}

	//recreation of fillRect with divs. this way you can click on them, and some other stuff.
	function drawdiv(x,y,w,h,txt = "",extraclass=""){
		let maindiv = document.getElementById("maindiv");
		let div = document.createElement("div");
		div.className = "fixed "+extraclass;
		div.style = "width:"+(w-10)+"px;height:"+(h-10)+"px;left:"+x+"px;top:"+y+"px;";
		div.textContent = txt.toString();
		maindiv.appendChild(div);
	}
	
	//actually a specialized battle div drawer.
	function drawdivlink(x,y,w,h,title,timestamp,battle,extraclass=""){
		let maindiv = document.getElementById("maindiv");
		let a = document.createElement("a");
		let div = document.createElement("div");
		
		let divicon = document.createElement("div");
		let smalltime = document.createElement("small");
		let span = document.createElement("span");
		let divformat = document.createElement("div");
		let divhost = document.createElement("div");
		
		div.className = "fixed "+extraclass;
		//min height has to be added here to stop things from shrinking on hover
		div.style = "width:"+(w-10)+"px;height:"+(h-5)+"px;min-height:"+(h-5)+"px;left:"+x+"px;top:"+y+"px;";
		
		//icon
		divicon.className = "battleicon botb-icon icons-formats-"+battle.format_tokens[0];
		
		//battle title
		span.textContent = title.toString();
		//timestamp
		smalltime.textContent = timestamp.toString();
		
		divformat.className = "smalldiv smalldivspacer";
		
		//now this might be a bad hack, but -- even though the length of the xhb (1, 2, 4) isn't returned
		//by the api (only its start and end timestamps) we can grab it's length in string form (ohb, 2hb,
		//4hb) from its cover art link, where it always appears in the same spot. this also saves a step
		//converting from duration to string.
		let xhbsizestring = battle.cover_art_url.slice(40,43).toUpperCase();
		
		divformat.textContent = battle.format_tokens[0] + " " + xhbsizestring;
		divhost.className = "smalldiv";
		divhost.textContent = battle.hosts_names;
	
		// a
		//  | div
		//  |   | divicon
		//  |   | smalltime
		//  |   | span
		//  |   | divformat
		//  |   | divhost
		
		div.appendChild(divicon);
		div.appendChild(smalltime);
		div.appendChild(span);
		
		div.appendChild(divformat);
		div.appendChild(divhost);
		
		a.href = battle.profileURL;
		a.appendChild(div);
		maindiv.appendChild(a);
	}

	//draws boxes for every battle in a list. old switches the color palette.
	function draw_battle_list(battles_list) {
		
		//the list needs to be sorted by start time so the inbetween-free-time calculation (at the end)
		//works properly. also means function mutates battles_list.
		battles_list.sort( (a,b) => ( pdt_to_epoch(a["start"]) - pdt_to_epoch(b["start"]) ) );
		
		let lastet = 0;
		
		for (let i in battles_list) {
	
			//filter non-xhb out (not strictly necessary because it already happens in the GET request....)
			if (battles_list[i].type != 3) continue;

			let old = false;
			if (battles_list[i]["period"] == "end") old = true;
			
			//assign class names (different colors)
			let cl = i%2?"battle newbattle1":"battle newbattle2";
			if (old) cl = i%2?"battle oldbattle1":"battle oldbattle2";
			
			st = new Date( pdt_to_epoch(battles_list[i]["start"]) );
			et = new Date( pdt_to_epoch(battles_list[i]["end"]  ) - 86400000 ); //subtract the default voting period of 24 hours
			
			let now = new Date();
			
			let start_days_remaining = days_from_epoch(st.getTime()) - days_from_epoch(now.getTime());
			let end_days_remaining =   days_from_epoch(et.getTime()) - days_from_epoch(now.getTime());
			let start_decimal_hours_absolute = st.getHours() + st.getMinutes()/60;
			let end_decimal_hours_absolute = et.getHours() + et.getMinutes()/60;
			
			//filter out battles more than a week away / yesterday or further
			if (start_days_remaining > 6) continue;
			if (end_days_remaining   < 0) continue;
			
			let timestring = clockstring(st.getHours(),st.getMinutes());
			
			if (start_days_remaining != end_days_remaining) {
				//this xhb crosses the day boundry, must be drawn in two parts

				if (start_days_remaining >= 0) {
					drawdivlink(
						xunit*6*start_days_remaining+xunit,
						yunit+yunit/2*start_decimal_hours_absolute,
						xunit*6-paddingpx, 
						yunit/2*(24 - start_decimal_hours_absolute),
						battles_list[i].title,
						timestring,
						battles_list[i],
						cl);
				}
				
				//this is the residual part of the xhb the next day after 12am.
				//it has no name or timestamp so it is visually different from
				//an xhb that starts at 12am. drawdivlink() still draws its
				//format icon.
				if (end_days_remaining <= 6) {
					drawdivlink(
						xunit*6*end_days_remaining+xunit,
						yunit,
						xunit*6-paddingpx,
						yunit/2*end_decimal_hours_absolute,
						"...",
						"",
						battles_list[i],
						cl);
				}
				
			} else {
				//the standard xhb draw call.
				drawdivlink(
					xunit*6*start_days_remaining+xunit,
					yunit+yunit/2*start_decimal_hours_absolute,
					xunit*6-paddingpx,
					yunit/2*(end_decimal_hours_absolute - start_decimal_hours_absolute),
					battles_list[i].title,
					timestring,
					battles_list[i], cl);
			}
			
			
			//list the free time inbetween the battles
			//  [____________]
			//    free: 30m
			//  [````````````]
			//  ^ my awesome diagram
			if (lastet) {		
				freetimedecimalhours = (st.getTime() - lastet.getTime())/3600000;
				//filter out sub 30 minutes
				if (freetimedecimalhours>.5) {
					let fh = Math.floor(freetimedecimalhours);
					let fm = Math.floor((freetimedecimalhours%1)*60);
					let timestring = fh ? (fh+"h "+fm+"m") : (fm+"m");
					
					//this text should be placed at the midpoint time between the end of the first
					//xhb and the start of the second. we'll just average the two and use the same
					//math we've been using to convert the timestamp into x,y pos.
					let betweentimetimestamp = new Date( (st.getTime() + lastet.getTime())/2 );
					let between_days_remaining = days_from_epoch(betweentimetimestamp.getTime()) - days_from_epoch(now.getTime());
					let between_decimal_hours_absolute = betweentimetimestamp.getHours() + betweentimetimestamp.getMinutes()/60;
					
					ctx.font = fontpx + "px sans-serif";
					ctx.textAlign = "center";
					draw_outlined_text( 
						"free: " + timestring,
						xunit*6*between_days_remaining+xunit*4,
						yunit+yunit/2*between_decimal_hours_absolute+3,
						palettecolor14,
						fontoutlinecolor
					)
				}
			}
			
			lastet = et;
		}
	}

	//clear and draw empty schedule
	function clear() {
		let now = new Date();
		
		//clear the canvases and the divs out
		ctx.clearRect(0, 0, width, height);
		ctxtop.clearRect(0, 0, width, height);
		document.getElementById("maindiv").innerHTML = "";
		
		//top left box
		ctx.fillStyle = palettecolor3;
		ctx.beginPath();
		ctx.roundRect(0, 0, xunit-paddingpx, yunit-paddingpx, borderradius);
		ctx.fill()
		//top left box top shading
		ctx.fillStyle = topshadegradient;
		ctx.beginPath();
		ctx.roundRect(0, 0, xunit-paddingpx, yunit-paddingpx, borderradius);
		ctx.fill();
		
		//ruler am
		ctx.fillStyle = palettecolor3;
		ctx.beginPath();
		ctx.roundRect(0, yunit, xunit-paddingpx, 6*yunit-paddingpx, borderradius);
		ctx.fill()
		//ruler pm
		ctx.beginPath();
		ctx.roundRect(0, 7*yunit, xunit-paddingpx, 6*yunit, borderradius);
		ctx.fill()
		
		
		ctx.font = fontpx + "px sans-serif";
		for (let j=	0; j < 24; j++) {	
			//ruler 24 hour grid (skips 0 and 12)
			if (j%12!=0) {
				ctx.fillStyle = bggridcolor;
				ctx.fillRect(0, yunit/2*j + yunit + 1, xunit-paddingpx, linethickness);
			}
			//hour numbers
			ctx.textAlign = "left";
			draw_outlined_text(j.toString().length-1?j:"0"+j, 3, yunit/2*j + yunit + 1 + fontpx, palettecolor1, fontoutlinecolor);
			
		}
		
		
		//header boxes and main (big) boxes
		for (let i = 0; i < 7; i++) {
			
			//header box
			ctx.fillStyle = palettecolor3;
			ctx.beginPath();
			ctx.roundRect(xunit*6*i+xunit, 0, xunit*6-paddingpx, yunit-paddingpx, borderradius);
			ctx.fill();
			
			//top shading
			ctx.fillStyle = topshadegradient;
			ctx.beginPath();
			ctx.roundRect(xunit*6*i+xunit, 0, xunit*6-paddingpx, yunit-paddingpx, borderradius);
			ctx.fill();
			
			//header day text
			ctx.textAlign = "center";
			ctx.font = "bold " + dayfontpx + "px Verdana";
			let d = new Date(now.getTime() + i*24*3600000);
			draw_outlined_text( 
				parse_day(d.getDay()) + " " + (d.getMonth()+1).toString() + "/" + d.getDate().toString(),
				xunit*6*i + xunit*4 - 3, 
				yunit/2 + 3, 
				palettecolor1, 
				fontoutlinecolor);
			
			//big box am
			ctx.fillStyle = bgAMcolor;
			ctx.fillRect(xunit*6*i+xunit, yunit, xunit*6-paddingpx, 6*yunit-paddingpx);
			//big box pm
			ctx.fillStyle = bgPMcolor;
			ctx.fillRect(xunit*6*i+xunit, 7*yunit, xunit*6-paddingpx, 6*yunit);
			
			ctx.fillStyle = bggridcolor;
			for (let j=0; j < 24; j++) {
				//big boxes 24 hour grid
				ctx.fillRect(xunit*6*i+xunit, yunit/2*j + yunit + 1, xunit*6-paddingpx, linethickness);
			}
		}
	}		

	//draw the little pin shaped marker
	function draw_current_time_marker() {
		let now = new Date();
		let current_decimal_hours = now.getHours() + now.getMinutes()/60;
		
		//line dropshadow
		ctxtop.fillStyle = fontoutlinecolor;
		ctxtop.fillRect(xunit, yunit+yunit/2*current_decimal_hours, xunit*6-paddingpx, linethickness+1);
		
		//circle dropshadow
		ctxtop.beginPath();
		ctxtop.arc(xunit, yunit+yunit/2*current_decimal_hours+1, 5, 0, 6.28);
		ctxtop.fill();		

		
		//line
		ctxtop.fillStyle = palettecolor1;
		ctxtop.fillRect(xunit, yunit+yunit/2*current_decimal_hours, xunit*6-paddingpx, linethickness);
		
		//big 5px circle
		ctxtop.beginPath();
		ctxtop.arc(xunit, yunit+yunit/2*current_decimal_hours, 5, 0, 6.28);
		ctxtop.fill();		
		
		//little 3px circle
		ctxtop.fillStyle = palettecolor2;
		ctxtop.beginPath();
		ctxtop.arc(xunit, yunit+yunit/2*current_decimal_hours, 3, 0, 6.28);
		ctxtop.fill();
	}
	
	
	function draw_mouse_crosshairs(x=MOUSE_LASTX,y=MOUSE_LASTY,clicking=false) {
		
		//snap y to 15 minutes
		//one hour is yunit/2 so 15 minutes is yunit/8
		let snappedy = y;
		if (SHIFT) snappedy = Math.round((y-yunit)/(yunit/8))*(yunit/8)+yunit;
		
		//snap x left to day boundary
		let snappedx = Math.floor((x-xunit)/(xunit*6))*xunit*6+xunit;
		
		
		// --- MOUSE TIME / TEXTDISPLAY HANDLING ------------------------------------------------------------------
		
		//mtime is decimal hours since the top left (12am at whatever day that is)
		let mtime = coords_to_decimal_hours(x,snappedy);
		
		let [mtimetext,mtimerelativetext] = decimal_hours_to_datetimestrings(mtime);
		
		textdisplay("Mouse position: " + mtimetext + " / in " + mtimerelativetext);
		
		
		// ---- PREVIEW AND MARK HANDLING -------------------------------------------------------------------------
		
		//set mark if clicking (we do this here because we already have the mouse
		//coords and did the snapping math already.)
		//however if the mark already exists, and the user is clicking on the mark's
		//position, clear the mark.
		if (clicking) {
			if (MARK_EXISTS & (MARK_Y == snappedy)) {
				MARK_EXISTS = false;
				TEXT_DISPLAY_PERSISTENT = "";
				textdisplay("Cleared mark.");
			} else {
				MARK_EXISTS = true;
				MARK_X = snappedx;
				MARK_Y = snappedy;
				MARK_TIME = coords_to_decimal_hours(MARK_X, MARK_Y);
				let [marktimestr,markrelativetimestr] = decimal_hours_to_datetimestrings(MARK_TIME);
				TEXT_DISPLAY_PERSISTENT = "Mark: " + marktimestr + " / in " + markrelativetimestr;
				textdisplay();
			}
		}
		
		//draw mark
		if (MARK_EXISTS) {
			//draw line across the day
			ctxtop.fillStyle = palettecolor2;
			dashed_horizontal_line( MARK_X, MARK_Y, xunit*6-paddingpx, linethickness, 20, 0.7, ctxtop );
			
			//draw bicolored line across the ruler
			ctxtop.fillRect( 0, MARK_Y, xunit-paddingpx, linethickness );
			ctxtop.fillStyle = palettecolor1;
			dashed_horizontal_line( 0, MARK_Y, xunit-paddingpx, linethickness, 4, 0.5, ctxtop );
			
			ctxtop.strokeStyle = palettecolor2;
			//big 5px circle
			ctxtop.beginPath();
			ctxtop.arc(MARK_X, MARK_Y, 5, 0, 6.28);
			ctxtop.stroke();		
			
			ctxtop.strokeStyle = palettecolor1;
			//little 3px circle
			ctxtop.beginPath();
			ctxtop.arc(MARK_X, MARK_Y, 3, 0, 6.28);
			ctxtop.stroke();
		}
		
		
		//draw preview shaded box:
		//set up our reference (top of the shaded region) which will be the mouse cursor
		//or the mark if it exists. if it's on the mouse, don't draw it when the mouse
		//is out of bounds
		let draw_preview = true;
		let reference_x, reference_y, reference_time;
		if (MARK_EXISTS) {
			reference_x = MARK_X;
			reference_y = MARK_Y;
			reference_time = MARK_TIME;
		} else {
			reference_x = snappedx;
			reference_y = snappedy;
			reference_time = mtime;
			if (x<xunit | y<yunit) draw_preview = false;
		}
			
		if ( (draw_preview) & (XHB_PREVIEW_MODE != 0) ) {
			//map mode (linear) to xhb size (0h, 1h, 2h, 4h )
			let xhbhours = Math.floor(2**(XHB_PREVIEW_MODE-1));
			
			//to correctly draw a line in x hours from now, we need to do it as a time operation and then
			//convert back to coordinates.
			
			let mxhb_endtime = reference_time + xhbhours;
			
			let mxhb_endtime_days = Math.floor(mxhb_endtime/24);
			let mxhb_endtime_hours = mxhb_endtime%24;
			
			let mxhb_endtime_x = xunit + mxhb_endtime_days*xunit*6;
			let mxhb_endtime_y = yunit + mxhb_endtime_hours*yunit/2;
			
			//dashed line one hour under the mouse
			ctxtop.fillStyle = palettecolor14;
			dashed_horizontal_line( mxhb_endtime_x, mxhb_endtime_y, xunit*6-paddingpx, linethickness, 20, 0.7, ctxtop );
			//...and corresponding dashed line on the ruler on the left
			dashed_horizontal_line( 0, mxhb_endtime_y, xunit-paddingpx, linethickness, 4, 0.7, ctxtop );
			
			
			//now, draw a filled rectangle marking the xhb. this needs to be split in two if it crosses the day boundary.
			ctxtop.fillStyle = palettecolor14+"44";
			
			let clamped_hours = Math.min( xhbhours+(reference_time%24), 24 ) - (reference_time%24);
			
			//first part on the day
			ctxtop.fillRect( reference_x,reference_y +1, xunit*6-paddingpx, clamped_hours*yunit/2 -1 ); 
			//first part on the ruler
			ctxtop.fillRect( 0,reference_y +1 ,xunit-paddingpx, clamped_hours*yunit/2 -1 ); 
			
			if (reference_x != mxhb_endtime_x) {
				//second part on the next day (at mxhb_endtime_x)
				ctxtop.fillRect( mxhb_endtime_x,yunit,xunit*6-paddingpx, mxhb_endtime_hours*yunit/2 ); 
				//second part on the ruler
				ctxtop.fillRect( 0,yunit,xunit-paddingpx,  mxhb_endtime_hours*yunit/2 ); 
			}
		}
		
		
		// --- MOUSE GRAPHICS HANDLING ----------------------------------------------------------------------------
		
		//the mouse related cursor and line need to be drawn on top, so they happen last.
		//this assignment only makes it through to the widget if the mouse is off the grid
		ctxtop.strokeStyle = palettecolor1;
		
		//only draw the line if mouse is on the grid
		if (x>=xunit & y>=yunit) {
			ctxtop.fillStyle = palettecolor2;
			ctxtop.strokeStyle = palettecolor2;
			
			//line across the day the mouse is over
			ctxtop.fillRect( snappedx,snappedy,xunit*6-paddingpx,linethickness );
			//line that marks the ruler on the left
			ctxtop.fillRect( 0,snappedy,xunit-paddingpx,linethickness );
		}
		
		//draw the little round widget thing that animates
		ctxtop.beginPath();
		ctxtop.arc(x,y, 6, CROSSHAIRFRAME*.03, CROSSHAIRFRAME*.03+5);
		
		let xsize = 8;
		let s = Math.sin(CROSSHAIRFRAME*.03)*xsize;
		let c = Math.cos(CROSSHAIRFRAME*.03)*xsize;
		ctxtop.moveTo(x+s,y+c);
		ctxtop.lineTo(x-s,y-c);
		ctxtop.moveTo(x-s,y+c);
		ctxtop.lineTo(x+s,y-c);
		ctxtop.stroke();
		
		CROSSHAIRFRAME++;
		CROSSHAIRFRAME%=419;
		
		
		//sometimes this function gets called to update the mouse crosshairs, but whatever is calling it
		//doesn't know where the mouse is, only that it needs to be updated. storing the last position in
		//a global and defaulting to it lets us call the function anywhere we want.
		MOUSE_LASTX = x;
		MOUSE_LASTY = y;
	}
	
	
	
	
	

	
	
	
	//the full draw cycle, which runs every 2 minutes
	function draw() {
		
		let now = new Date();
		let clocks = " (" + clockstring(now.getHours(),now.getMinutes()) + ")";
		
		textdisplay("Refreshing... " + clocks);
		
		

		let req = new XMLHttpRequest();
		req.addEventListener('load', (event) => {
			textdisplay("Loaded!" + clocks);
			clear();

			draw_battle_list(req.response);
			draw_current_time_marker();
		});
		req.open("GET", "https://battleofthebits.com/api/v1/battle/list/0/20?sort=start&desc=true&filters=type~3");
		req.responseType = 'json';
		req.send();
	}
	
	//if we get the graphix up as soon as possible it looks better, so extra half-draw call 
	//before the http requests come in
	
	//the divs that represent battles are sandwiched
	//between two canvases, the bottom is the background with the days, hour-ruler, and grid,
	//the top one has the mouse crosshairs and the current time marker-pin-thing.
	//clear() draws the bottom canvas, which is called right after the http requests return,
	//and then right after, the battle divs are drawn. then the topcanvas is drawn, although
	//moving the mouse over the agenda also redraws the topcanvas.
	clear();
	draw_current_time_marker();
	
	draw();
	
	setInterval(draw,120000);
	
	//now set up input handling functions.
	//many things need to trigger the mouse function.
	document.getElementById("maindiv").addEventListener('mousemove', (event) => {
		let m = document.getElementById("maindiv").getBoundingClientRect();
		let mx = event.x - m.x;
		let my = event.y - m.y;
		
		ctxtop.clearRect(0, 0, width, height);
		draw_current_time_marker();
		draw_mouse_crosshairs(mx,my);
	});
	
	document.getElementById("maindiv").addEventListener('mousedown', (event) => {
		let m = document.getElementById("maindiv").getBoundingClientRect();
		let mx = event.x - m.x;
		let my = event.y - m.y;
		
		ctxtop.clearRect(0, 0, width, height);
		draw_current_time_marker();
		draw_mouse_crosshairs(mx,my,true);
	});
	
	addEventListener("keyup", (event) => { 
		if (event.key == "Shift") {
			SHIFT = event.shiftKey;
			
			ctxtop.clearRect(0, 0, width, height);
			draw_current_time_marker();
			draw_mouse_crosshairs();
		}
	});
	
	addEventListener('keydown', (event) => {
		switch (event.key) {
			case "Shift":
				SHIFT = event.shiftKey;
			
				ctxtop.clearRect(0, 0, width, height);
				draw_current_time_marker();
				draw_mouse_crosshairs();
				break;
				
			case " ":
				XHB_PREVIEW_MODE++;
				XHB_PREVIEW_MODE%=4;
				
				ctxtop.clearRect(0, 0, width, height);
				draw_current_time_marker();
				draw_mouse_crosshairs();
				
				//drawing the crosshairs calls textdisplay() so call it after here to overwrite
				XHB_PREVIEW_MODE ?
					textdisplay( "Previewing a " + [,"OHB.","2HB.","4HB."][XHB_PREVIEW_MODE])
					:
					textdisplay( "Preview disabled." );
				
				break;
				
			case "Escape":
				//escape erases the mark
				MARK_EXISTS = false;
				TEXT_DISPLAY_PERSISTENT = "";
				
				ctxtop.clearRect(0, 0, width, height);
				draw_current_time_marker();
				draw_mouse_crosshairs();
				
				textdisplay("Cleared mark.");
		}
	});

});



