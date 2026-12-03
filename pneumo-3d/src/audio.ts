export class ToyAudio {
  private ctx?:AudioContext; enabled=true;
  unlock(){if(!this.ctx){this.ctx=new AudioContext();}if(this.ctx.state==='suspended')void this.ctx.resume();}
  private tone(freq:number,duration:number,type:OscillatorType='sine',gain=.04){
    if(!this.enabled||!this.ctx)return;const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(gain,this.ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,this.ctx.currentTime+duration);o.connect(g);g.connect(this.ctx.destination);o.start();o.stop(this.ctx.currentTime+duration);
  }
  pump(){this.tone(92+Math.random()*24,.12,'triangle',.045);this.tone(210,.08,'square',.012);}
  release(){this.tone(480,.2,'sawtooth',.035);this.tone(165,.3,'triangle',.025);}
  rolling(speed:number){if(speed>.2)this.tone(42+speed*7,.045,'sine',.004+speed*.0008);}
  toggle(){this.enabled=!this.enabled;return this.enabled;}
}
