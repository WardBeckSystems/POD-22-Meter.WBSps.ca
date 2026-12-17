// A meter of eight channels on a page
import { Pod22Rack8 } from '../web/pod22-micro';

const bars = new Pod22Rack8(document.querySelector<HTMLElement>('#bars')!, 8);
const levels = { peak: Array(8).fill(-12), rms: Array(8).fill(-18) }; // dBFS for each channel
const frame = () => { bars.render(levels); requestAnimationFrame(frame); }; // null = no signal
frame();
