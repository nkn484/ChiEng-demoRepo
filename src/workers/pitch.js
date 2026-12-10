import {analyzePitch} from '../modules/pitch.js';
self.onmessage=event=>{try{self.postMessage({result:analyzePitch(event.data)});}catch(error){self.postMessage({error:error.message});}};
